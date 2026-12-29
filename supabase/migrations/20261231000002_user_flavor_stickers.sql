-- User-chosen sticker photo for Pop Collection (defaults to can sticker)

create table if not exists public.user_flavor_stickers (
  user_id uuid not null references public.profiles(id) on delete cascade,
  flavor_key text not null,
  image_url text,
  updated_at timestamptz not null default now(),
  primary key (user_id, flavor_key)
);

alter table public.user_flavor_stickers enable row level security;

drop policy if exists "user_flavor_stickers select own" on public.user_flavor_stickers;
create policy "user_flavor_stickers select own" on public.user_flavor_stickers
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "user_flavor_stickers insert own" on public.user_flavor_stickers;
create policy "user_flavor_stickers insert own" on public.user_flavor_stickers
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "user_flavor_stickers update own" on public.user_flavor_stickers;
create policy "user_flavor_stickers update own" on public.user_flavor_stickers
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "user_flavor_stickers delete own" on public.user_flavor_stickers;
create policy "user_flavor_stickers delete own" on public.user_flavor_stickers
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.user_flavor_stickers to authenticated;
