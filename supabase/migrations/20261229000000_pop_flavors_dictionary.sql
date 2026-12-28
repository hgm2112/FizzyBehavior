-- Global Pop Dictionary
-- Additive migration: creates pop_flavors, seeds diet/zero-sugar pops, links pop_logs.flavor_id.

create extension if not exists pgcrypto;

create table if not exists public.pop_flavors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Case-insensitive uniqueness ("Coke Zero" == "coke zero")
create unique index if not exists pop_flavors_name_lower_uidx
  on public.pop_flavors (lower(trim(name)));

-- Seed popular diet/zero-sugar US pops
insert into public.pop_flavors (name) values
  ('Diet Coke'),
  ('Coke Zero'),
  ('Diet Dr Pepper'),
  ('Dr Pepper Zero'),
  ('Sprite Zero'),
  ('Pepsi Zero'),
  ('Diet Pepsi'),
  ('Mountain Dew Zero'),
  ('Diet Mountain Dew'),
  ('Starry Zero'),
  ('Fanta Zero'),
  ('A&W Zero Sugar Root Beer'),
  ('Barq’s Zero Sugar Root Beer'),
  ('Canada Dry Zero Sugar Ginger Ale'),
  ('Schweppes Zero Sugar Ginger Ale'),
  ('7UP Zero'),
  ('Sunkist Zero'),
  ('Fresca'),
  ('Diet Barq’s Root Beer'),
  ('Pibb Zero')
on conflict ((lower(trim(name)))) do nothing;

-- Add flavor_id to pop_logs (keep flavor text for display/compatibility)
alter table public.pop_logs
  add column if not exists flavor_id uuid references public.pop_flavors(id);

-- Backfill dictionary from existing log flavors
insert into public.pop_flavors (name)
select distinct trim(flavor)
from public.pop_logs
where flavor is not null and trim(flavor) <> ''
on conflict ((lower(trim(name)))) do nothing;

-- Backfill flavor_id on existing logs
update public.pop_logs pl
set flavor_id = pf.id
from public.pop_flavors pf
where pl.flavor_id is null
  and pl.flavor is not null
  and lower(trim(pl.flavor)) = lower(trim(pf.name));

create index if not exists pop_logs_flavor_id_idx on public.pop_logs (flavor_id);

-- RLS / grants
alter table public.pop_flavors enable row level security;

drop policy if exists "pop_flavors select" on public.pop_flavors;
create policy "pop_flavors select" on public.pop_flavors
  for select to authenticated using (true);

drop policy if exists "pop_flavors insert" on public.pop_flavors;
create policy "pop_flavors insert" on public.pop_flavors
  for insert to authenticated with check (char_length(trim(name)) > 0);

grant select, insert on public.pop_flavors to authenticated;
