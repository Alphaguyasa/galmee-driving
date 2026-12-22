-- dr_instructor_accounts: link an instructor to a staff login so instructors can see their own day
-- (ROADMAP "Instructor accounts").
--
-- dr_instructors.user_id: the login of that instructor, at most one instructor per login in a business.
-- Owners and managers set it with the existing update policy (dr_instructors_upd); a trigger refuses a login
-- that is not an active member of the same business, so a link can never point outside the school.
-- Nothing else changes: lessons stay readable by every member of the school as today; the app filters
-- "my day" by the instructor linked to the signed-in user.

alter table public.dr_instructors add column user_id uuid references public.profiles(user_id) on delete set null;
create unique index dr_instructors_user_idx on public.dr_instructors (tenant_id, user_id) where user_id is not null;
create index dr_instructors_user_fk_idx on public.dr_instructors (user_id);

create or replace function private.dr_instructor_user_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null and not exists (
    select 1 from public.profiles p where p.user_id = new.user_id and p.tenant_id = new.tenant_id and p.active
  ) then
    raise exception 'user_not_in_business' using errcode = '22023';
  end if;
  return new;
end $$;
revoke all on function private.dr_instructor_user_check() from public, anon, authenticated;

create trigger dr_instructors_user_check
  before insert or update of user_id, tenant_id on public.dr_instructors
  for each row execute function private.dr_instructor_user_check();
