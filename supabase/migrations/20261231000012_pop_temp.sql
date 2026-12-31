-- Optional serving temp tag for pop logs (does not affect ratings/badges).
alter table public.pop_logs
  add column if not exists temp text;

alter table public.pop_logs
  drop constraint if exists pop_logs_temp_check;

alter table public.pop_logs
  add constraint pop_logs_temp_check
  check (temp is null or temp in ('warm', 'room', 'cool', 'chilled', 'frozen'));
