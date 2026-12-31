-- Track whether a pop was logged as "past pop" (backfilled) vs live.
-- Backfilled timestamps are guesses, so time-based badges must not use them.

alter table public.pop_logs
  add column if not exists is_backfill boolean not null default false;
