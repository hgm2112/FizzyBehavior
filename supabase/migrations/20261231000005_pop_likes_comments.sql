-- Pop likes + comments (squad social interactions)
-- Additive migration.

create table if not exists public.pop_likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  pop_id uuid not null references public.pop_logs(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, pop_id)
);

create index if not exists pop_likes_pop_id_idx on public.pop_likes (pop_id);
create index if not exists pop_likes_user_id_idx on public.pop_likes (user_id);

create table if not exists public.pop_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  pop_id uuid not null references public.pop_logs(id) on delete cascade,
  text text not null check (char_length(trim(text)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists pop_comments_pop_id_created_at_idx on public.pop_comments (pop_id, created_at);

alter table public.pop_likes enable row level security;
alter table public.pop_comments enable row level security;

grant select, insert, delete on public.pop_likes to authenticated;
grant select, insert on public.pop_comments to authenticated;

-- likes: can read likes for pops you can see
drop policy if exists "pop_likes select visible" on public.pop_likes;
create policy "pop_likes select visible" on public.pop_likes
  for select to authenticated
  using (
    exists (
      select 1
      from public.pop_logs pl
      where pl.id = pop_id
        and (pl.user_id = auth.uid() or (pl.squad_id is not null and public.is_squad_member(pl.squad_id)))
    )
  );

-- likes: can like someone else's visible pop (not your own)
drop policy if exists "pop_likes insert own" on public.pop_likes;
create policy "pop_likes insert own" on public.pop_likes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.pop_logs pl
      where pl.id = pop_id
        and pl.user_id <> auth.uid()
        and (pl.squad_id is not null and public.is_squad_member(pl.squad_id))
    )
  );

-- likes: can remove your own like
drop policy if exists "pop_likes delete own" on public.pop_likes;
create policy "pop_likes delete own" on public.pop_likes
  for delete to authenticated
  using (user_id = auth.uid());

-- comments: can read comments for pops you can see
drop policy if exists "pop_comments select visible" on public.pop_comments;
create policy "pop_comments select visible" on public.pop_comments
  for select to authenticated
  using (
    exists (
      select 1
      from public.pop_logs pl
      where pl.id = pop_id
        and (pl.user_id = auth.uid() or (pl.squad_id is not null and public.is_squad_member(pl.squad_id)))
    )
  );

-- comments: can comment on visible pops (including your own, if you want)
drop policy if exists "pop_comments insert own" on public.pop_comments;
create policy "pop_comments insert own" on public.pop_comments
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.pop_logs pl
      where pl.id = pop_id
        and (pl.user_id = auth.uid() or (pl.squad_id is not null and public.is_squad_member(pl.squad_id)))
    )
  );
