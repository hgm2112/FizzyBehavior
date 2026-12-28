-- Fizzy Behavior (Pop Squad) - Supabase schema
-- Run this in Supabase → SQL Editor.

-- 1) Profiles (one per person)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  friend_code text not null unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  constraint friend_code_format check (char_length(friend_code) = 6)
);

-- 2) Squads
create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- 3) Squad members (a person can be in one squad)
create table if not exists public.squad_members (
  squad_id uuid not null references public.squads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (squad_id, user_id),
  unique (user_id)
);

-- 4) Pop logs
create table if not exists public.pop_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  squad_id uuid references public.squads(id) on delete set null,
  drank_at timestamptz not null default now(),
  flavor text not null,
  type text not null check (type in ('Can', 'Fountain', 'Glass Bottle', 'Plastic Bottle')),
  crispy int not null check (crispy between 1 and 10),
  syrup int not null check (syrup between 1 and 10),
  hit int not null check (hit between 1 and 10),
  image_url text,
  created_at timestamptz not null default now()
);

create index if not exists pop_logs_user_drank_at_idx on public.pop_logs (user_id, drank_at desc);
create index if not exists pop_logs_squad_drank_at_idx on public.pop_logs (squad_id, drank_at desc);

-- 5) Helper: is the current user in this squad?
create or replace function public.is_squad_member(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.squad_members
    where squad_id = sid and user_id = auth.uid()
  );
$$;

-- 6) Helper: join a squad by friend code (creates a squad if needed)
create or replace function public.join_squad_by_code(code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_user uuid;
  target_squad uuid;
  my_squad uuid;
  new_squad uuid;
  normalized text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  normalized := upper(trim(code));

  select id into target_user
  from public.profiles
  where friend_code = normalized;

  if target_user is null then
    raise exception 'No one found with that friend code.';
  end if;

  if target_user = auth.uid() then
    raise exception 'That is your own code. Share it with a friend!';
  end if;

  select squad_id into my_squad from public.squad_members where user_id = auth.uid();
  select squad_id into target_squad from public.squad_members where user_id = target_user;

  if my_squad is not null and target_squad is not null then
    if my_squad = target_squad then
      return my_squad; -- already in same squad
    end if;
    raise exception 'You are already in a squad, and that friend is in a different squad.';
  end if;

  if my_squad is not null then
    insert into public.squad_members (squad_id, user_id) values (my_squad, target_user)
    on conflict do nothing;
    update public.pop_logs set squad_id = my_squad where user_id = target_user and squad_id is null;
    return my_squad;
  end if;

  if target_squad is not null then
    insert into public.squad_members (squad_id, user_id) values (target_squad, auth.uid())
    on conflict do nothing;
    update public.pop_logs set squad_id = target_squad where user_id = auth.uid() and squad_id is null;
    return target_squad;
  end if;

  insert into public.squads default values returning id into new_squad;
  insert into public.squad_members (squad_id, user_id) values (new_squad, auth.uid());
  insert into public.squad_members (squad_id, user_id) values (new_squad, target_user);
  update public.pop_logs set squad_id = new_squad where user_id in (auth.uid(), target_user) and squad_id is null;
  return new_squad;
end;
$$;

grant execute on function public.join_squad_by_code(text) to authenticated;
grant execute on function public.is_squad_member(uuid) to authenticated;

-- Table privileges (RLS still controls row access)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select on public.squads to authenticated;
grant select on public.squad_members to authenticated;
grant select, insert, update, delete on public.pop_logs to authenticated;

-- 7) Row Level Security
alter table public.profiles enable row level security;
alter table public.squads enable row level security;
alter table public.squad_members enable row level security;
alter table public.pop_logs enable row level security;

-- Profiles: anyone signed in can read basic profiles (needed for friend-code lookup & squad display);
-- users can insert/update only their own.
drop policy if exists "profiles select" on public.profiles;
create policy "profiles select" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Squads: members can see their squad
drop policy if exists "squads select member" on public.squads;
create policy "squads select member" on public.squads
  for select to authenticated using (public.is_squad_member(id));

-- Squad members: members can see members of their squad; users can see their own membership
drop policy if exists "squad_members select" on public.squad_members;
create policy "squad_members select" on public.squad_members
  for select to authenticated
  using (user_id = auth.uid() or public.is_squad_member(squad_id));

-- (Inserts into squad_members happen via the join_squad_by_code function.)

-- Pop logs: owner can do everything to their own; squad members can read each other's logs
drop policy if exists "pop_logs select" on public.pop_logs;
create policy "pop_logs select" on public.pop_logs
  for select to authenticated
  using (user_id = auth.uid() or (squad_id is not null and public.is_squad_member(squad_id)));

drop policy if exists "pop_logs insert own" on public.pop_logs;
create policy "pop_logs insert own" on public.pop_logs
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "pop_logs update own" on public.pop_logs;
create policy "pop_logs update own" on public.pop_logs
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "pop_logs delete own" on public.pop_logs;
create policy "pop_logs delete own" on public.pop_logs
  for delete to authenticated using (user_id = auth.uid());

-- 8) Storage bucket for pop photos
-- Create the bucket in Supabase Dashboard → Storage → New bucket:
--   Name: pop-photos
--   Public bucket: ON (so pop photos can be shown easily)
-- Then run the policies below.

insert into storage.buckets (id, name, public)
values ('pop-photos', 'pop-photos', true)
on conflict (id) do nothing;

drop policy if exists "pop photos public read" on storage.objects;
create policy "pop photos public read" on storage.objects
  for select to public
  using (bucket_id = 'pop-photos');

drop policy if exists "pop photos authenticated upload" on storage.objects;
create policy "pop photos authenticated upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'pop-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pop photos owner update" on storage.objects;
create policy "pop photos owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'pop-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "pop photos owner delete" on storage.objects;
create policy "pop photos owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'pop-photos' and (storage.foldername(name))[1] = auth.uid()::text);
