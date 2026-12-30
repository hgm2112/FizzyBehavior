-- Customizable avatar config for profiles
alter table public.profiles
  add column if not exists avatar_config jsonb;
