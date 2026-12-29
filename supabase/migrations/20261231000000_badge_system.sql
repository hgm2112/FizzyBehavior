-- Badge system: user_badges + safe award function

create table if not exists public.user_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  count int not null default 1 check (count >= 0),
  first_earned_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create index if not exists user_badges_user_id_idx on public.user_badges (user_id);

alter table public.user_badges enable row level security;

-- Badges are visible to signed-in users (shown on squad stats). Not sensitive.
drop policy if exists "user_badges select" on public.user_badges;
create policy "user_badges select" on public.user_badges
  for select to authenticated using (true);

-- Users can write their own badge rows (client-side evaluation).
drop policy if exists "user_badges insert own" on public.user_badges;
create policy "user_badges insert own" on public.user_badges
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "user_badges update own" on public.user_badges;
create policy "user_badges update own" on public.user_badges
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update on public.user_badges to authenticated;

-- Award/increment a badge safely. Allows awarding to yourself, or to a squad-mate
-- (needed for "bestie bubbles" so both users get it).
create or replace function public.award_badge(
  p_user_id uuid,
  p_badge_id text,
  p_max_count int
)
returns table(badge_id text, new_count int, did_change boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid;
  target_squad uuid;
  caller_squad uuid;
  existing_count int;
  capped_max int;
  next_count int;
begin
  caller := auth.uid();
  if caller is null then
    raise exception 'Not authenticated';
  end if;

  if p_badge_id is null or length(trim(p_badge_id)) = 0 then
    raise exception 'badge_id required';
  end if;

  capped_max := greatest(1, coalesce(p_max_count, 1));

  if p_user_id <> caller then
    select sm.squad_id into target_squad from public.squad_members sm where sm.user_id = p_user_id;
    select sm.squad_id into caller_squad from public.squad_members sm where sm.user_id = caller;
    if target_squad is null or caller_squad is null or target_squad <> caller_squad then
      raise exception 'Can only award badges to yourself or a squad-mate';
    end if;
  end if;

  select ub.count into existing_count
  from public.user_badges ub
  where ub.user_id = p_user_id and ub.badge_id = p_badge_id
  for update;

  if not found then
    insert into public.user_badges (user_id, badge_id, count, first_earned_at, updated_at)
    values (p_user_id, p_badge_id, 1, now(), now());
    return query select p_badge_id, 1, true;
    return;
  end if;

  if existing_count >= capped_max then
    return query select p_badge_id, existing_count, false;
    return;
  end if;

  next_count := existing_count + 1;
  update public.user_badges ub
  set count = next_count, updated_at = now()
  where ub.user_id = p_user_id and ub.badge_id = p_badge_id;

  return query select p_badge_id, next_count, true;
end;
$$;

grant execute on function public.award_badge(uuid, text, int) to authenticated;
