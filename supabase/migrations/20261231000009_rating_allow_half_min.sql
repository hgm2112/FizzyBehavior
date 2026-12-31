-- Allow 0.5 as the minimum rating (keep 0.5 step increments).

alter table public.pop_logs
  drop constraint if exists pop_logs_crispy_check,
  drop constraint if exists pop_logs_syrup_check,
  drop constraint if exists pop_logs_hit_check;

alter table public.pop_logs
  add constraint pop_logs_crispy_check check (crispy >= 0.5 and crispy <= 10 and (crispy * 2) = trunc(crispy * 2)),
  add constraint pop_logs_syrup_check  check (syrup  >= 0.5 and syrup  <= 10 and (syrup  * 2) = trunc(syrup  * 2)),
  add constraint pop_logs_hit_check    check (hit    >= 0.5 and hit    <= 10 and (hit    * 2) = trunc(hit    * 2));
