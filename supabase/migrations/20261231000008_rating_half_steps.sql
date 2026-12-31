-- Allow half-point ratings (0.5 steps) for crispy/syrup/hit.

alter table public.pop_logs
  alter column crispy type numeric(3,1) using crispy::numeric(3,1),
  alter column syrup  type numeric(3,1) using syrup::numeric(3,1),
  alter column hit    type numeric(3,1) using hit::numeric(3,1);

alter table public.pop_logs
  drop constraint if exists pop_logs_crispy_check,
  drop constraint if exists pop_logs_syrup_check,
  drop constraint if exists pop_logs_hit_check;

alter table public.pop_logs
  add constraint pop_logs_crispy_check check (crispy >= 1 and crispy <= 10 and (crispy * 2) = trunc(crispy * 2)),
  add constraint pop_logs_syrup_check  check (syrup  >= 1 and syrup  <= 10 and (syrup  * 2) = trunc(syrup  * 2)),
  add constraint pop_logs_hit_check    check (hit    >= 1 and hit    <= 10 and (hit    * 2) = trunc(hit    * 2));
