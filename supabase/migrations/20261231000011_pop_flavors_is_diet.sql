-- Mark which dictionary flavors count as diet/zero-sugar for discovery meters.

alter table public.pop_flavors
  add column if not exists is_diet boolean not null default true;

-- Known non-diet / non-zero-sugar rows (from squad data).
update public.pop_flavors
set is_diet = false
where lower(trim(name)) in (
  'dr pepper',
  'vanilla coke',
  'la croix pineapple coconut'
);

-- Check:
-- select name, is_diet from public.pop_flavors order by lower(name);
