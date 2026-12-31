-- Optional notes on pop logs.

alter table public.pop_logs
  add column if not exists notes text;
