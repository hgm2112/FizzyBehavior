-- Optional can/pop edition (e.g. christmas) - keeps flavor as the real flavor
alter table public.pop_logs
  add column if not exists edition text;
