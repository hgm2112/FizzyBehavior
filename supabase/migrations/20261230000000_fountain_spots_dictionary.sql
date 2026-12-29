-- Global Fountain Spots Dictionary
-- Additive migration: creates fountain_spots, seeds common MI/OH fast-food spots, links pop_logs.location_id.

create extension if not exists pgcrypto;

create table if not exists public.fountain_spots (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Case-insensitive uniqueness ("McDonald's" == "mcdonald's")
create unique index if not exists fountain_spots_name_lower_uidx
  on public.fountain_spots (lower(trim(name)));

-- Seed common Michigan/Ohio fast-food fountain spots
insert into public.fountain_spots (name) values
  ('McDonald''s'),
  ('Wendy''s'),
  ('Taco Bell'),
  ('Chick-fil-A'),
  ('Burger King'),
  ('Culver''s'),
  ('Arby''s'),
  ('Dairy Queen'),
  ('Subway'),
  ('Popeyes'),
  ('KFC'),
  ('Raising Cane''s'),
  ('Jimmy John''s'),
  ('Jersey Mike''s'),
  ('Five Guys'),
  ('Little Caesars'),
  ('Sonic'),
  ('Rally''s'),
  ('White Castle'),
  ('A&W')
on conflict ((lower(trim(name)))) do nothing;

-- Add location columns to pop_logs (keep location text for display/compatibility)
alter table public.pop_logs
  add column if not exists location text,
  add column if not exists location_id uuid references public.fountain_spots(id);

-- Backfill dictionary from any existing log locations (safe/no-op today)
insert into public.fountain_spots (name)
select distinct trim(location)
from public.pop_logs
where location is not null and trim(location) <> ''
on conflict ((lower(trim(name)))) do nothing;

-- Backfill location_id on existing logs
update public.pop_logs pl
set location_id = fs.id
from public.fountain_spots fs
where pl.location_id is null
  and pl.location is not null
  and lower(trim(pl.location)) = lower(trim(fs.name));

create index if not exists pop_logs_location_id_idx on public.pop_logs (location_id);

-- RLS / grants
alter table public.fountain_spots enable row level security;

drop policy if exists "fountain_spots select" on public.fountain_spots;
create policy "fountain_spots select" on public.fountain_spots
  for select to authenticated using (true);

drop policy if exists "fountain_spots insert" on public.fountain_spots;
create policy "fountain_spots insert" on public.fountain_spots
  for insert to authenticated with check (char_length(trim(name)) > 0);

grant select, insert on public.fountain_spots to authenticated;
