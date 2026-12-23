-- dr_corrections: putting right what was recorded wrong or has changed since, on one student.
--
-- 1. dr_cancel_payment(payment, reason): a payment recorded by mistake (wrong student, wrong amount, twice). The payment
--    and its receipt never change; the cancellation is its own row, one per payment, on its own day, with the reason and
--    who did it. The balance and the installments are open again for that amount. Owner and managers.
-- 2. dr_move_exam(exam, day, place) and dr_cancel_exam(exam): the office changed the date, or the student is not going.
--    Only while there is no result. A reminder with the old date that has not left yet is stopped; the next one has the
--    new date. Everyone who may add an exam may move it.
-- 3. dr_stop_student(enrollment, reason, close_balance): the student stops the course. Lessons still to come are cancelled
--    (instructor and car are free again) and exams without a result too. With close_balance the unpaid rest is let go:
--    the fee becomes what was paid. dr_resume_student(enrollment): the student is back. Owner and managers.
-- 4. dr_add_lessons(enrollment, lessons, amount, due, client_ref): lessons sold on top of the course, with their price as one
--    more installment. Owner and managers.
-- dr_owner_summary: money is net of today's cancellations (extra.cancelled_count / cancelled_total say it happened);
-- "owed" now also counts students who finished and still owe, and no longer anyone who stopped.

create table public.dr_payment_cancellations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  payment_id uuid not null unique references public.dr_payments(id) on delete cascade,
  enrollment_id uuid not null,
  amount numeric(12,2) not null check (amount > 0),
  method public.pay_method not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 200),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, enrollment_id) references public.dr_enrollments(tenant_id, id) on delete cascade
);
create index dr_payment_cancellations_day_idx on public.dr_payment_cancellations (tenant_id, created_at);
create index dr_payment_cancellations_student_idx on public.dr_payment_cancellations (tenant_id, enrollment_id);

create table public.dr_extra_lessons (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  enrollment_id uuid not null,
  lessons int not null check (lessons between 1 and 100),
  amount numeric(12,2) not null check (amount >= 0),
  client_ref uuid not null,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (tenant_id, client_ref),
  foreign key (tenant_id, enrollment_id) references public.dr_enrollments(tenant_id, id) on delete cascade
);
create index dr_extra_lessons_student_idx on public.dr_extra_lessons (tenant_id, enrollment_id);

alter table public.dr_enrollments
  add column stopped_at timestamptz,
  add column stop_reason text check (char_length(stop_reason) <= 200),
  add constraint dr_enrollments_stopped check ((status = 'withdrawn') = (stopped_at is not null)) not valid;

alter table public.dr_exams drop constraint dr_exams_result_check;
alter table public.dr_exams add constraint dr_exams_result_check check (result in ('pending', 'passed', 'failed', 'cancelled'));

alter table public.dr_payment_cancellations enable row level security;
alter table public.dr_extra_lessons enable row level security;
revoke all on public.dr_payment_cancellations, public.dr_extra_lessons from anon, authenticated;
grant select on public.dr_payment_cancellations, public.dr_extra_lessons to authenticated, service_role;
create policy dr_payment_cancellations_sel on public.dr_payment_cancellations for select to authenticated using (tenant_id = (select private.current_tenant()));
create policy dr_extra_lessons_sel on public.dr_extra_lessons for select to authenticated using (tenant_id = (select private.current_tenant()));

create function private.dr_corrector() returns uuid language plpgsql stable set search_path = public, private as $$
declare v uuid := private.dr_require_tenant();
begin
  if private.current_app_role() is null or private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed'; end if;
  return v;
end $$;

create function private.dr_cancel_payment(p_payment uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_corrector();
  p dr_payments%rowtype;
  v_row dr_enrollments%rowtype;
  v_id uuid;
  v_left numeric;
  v_take numeric;
  i record;
begin
  if coalesce(char_length(btrim(p_reason)), 0) not between 3 and 200 then raise exception 'reason_required'; end if;
  select * into p from dr_payments where id = p_payment and tenant_id = v_tenant;
  if not found then raise exception 'payment_not_found'; end if;
  v_row := private.dr_lock_enrollment(p.enrollment_id, v_tenant);
  -- After the lock, so two people pressing at once get one cancellation.
  select id into v_id from dr_payment_cancellations where payment_id = p_payment;
  if found then return v_id; end if;

  insert into dr_payment_cancellations (tenant_id, payment_id, enrollment_id, amount, method, reason, created_by)
  values (v_tenant, p.id, p.enrollment_id, p.amount, p.method, btrim(p_reason), auth.uid()) returning id into v_id;
  insert into credit_ledger (tenant_id, customer_id, type, amount, due_date, ref_table, ref_id, user_id)
  values (v_tenant, v_row.customer_id, 'debt', p.amount, (now() at time zone 'Africa/Addis_Ababa')::date, 'dr_payment_cancellations', v_id, auth.uid());
  update dr_enrollments set paid_total = paid_total - p.amount where id = v_row.id;

  -- The payment at registration was never part of the installments; the others filled them from the first on, so the
  -- last ones paid are the ones opened again.
  v_left := p.amount;
  if not (p.reference is not distinct from 'registration' and p.client_ref is null) then
    for i in select id, paid from dr_installments where enrollment_id = v_row.id and paid > 0 order by seq desc for update loop
      exit when v_left <= 0;
      v_take := least(v_left, i.paid);
      update dr_installments set paid = paid - v_take where id = i.id;
      v_left := v_left - v_take;
    end loop;
  end if;
  if v_left > 0 then
    insert into dr_installments (tenant_id, enrollment_id, seq, due_on, amount)
    values (v_tenant, v_row.id, coalesce((select max(seq) from dr_installments where enrollment_id = v_row.id), 0) + 1, (now() at time zone 'Africa/Addis_Ababa')::date, v_left);
  end if;
  return v_id;
end $$;

-- Stops reminders about this exam that have not left yet. One message can also carry a lesson or an installment, so
-- everything in it is forgotten and the next evening's run writes it again, with today's facts.
create function private.dr_forget_exam_reminders(p_exam uuid, p_tenant uuid) returns void
language plpgsql set search_path = public, private as $$
declare v_ids uuid[];
begin
  with waiting as (
    select n.id from notifications n
     where n.tenant_id = p_tenant and n.status = 'queued' and n.claimed_until is null
       and (n.id in (select notification_id from dr_exam_nudges where exam_id = p_exam)
         or n.id in (select notification_id from dr_reminders where kind = 'exam' and ref_id = p_exam))
     for update
  ), gone as (
    update notifications n set status = 'skipped' from waiting w where n.id = w.id returning n.id
  )
  select coalesce(array_agg(id), '{}') into v_ids from gone;
  delete from dr_reminders where tenant_id = p_tenant and notification_id = any (v_ids);
  -- A new date deserves its own list of missing papers, also when the first one was sent.
  delete from dr_exam_nudges where exam_id = p_exam;
end $$;

create function private.dr_move_exam(p_exam uuid, p_exam_on date, p_place text)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_require_tenant();
  x dr_exams%rowtype;
  v_place text := nullif(btrim(coalesce(p_place, '')), '');
begin
  if p_exam_on is null then raise exception 'bad_date'; end if;
  if char_length(v_place) > 120 then raise exception 'bad_place'; end if;
  select * into x from dr_exams where id = p_exam and tenant_id = v_tenant for update;
  if not found then raise exception 'exam_not_found'; end if;
  if x.result <> 'pending' then raise exception 'exam_done'; end if;
  if x.exam_on = p_exam_on and x.place is not distinct from v_place then return; end if;
  update dr_exams set exam_on = p_exam_on, place = v_place where id = p_exam;
  perform private.dr_forget_exam_reminders(p_exam, v_tenant);
end $$;

create function private.dr_cancel_exam(p_exam uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_tenant(); v_result text;
begin
  select result into v_result from dr_exams where id = p_exam and tenant_id = v_tenant for update;
  if not found then raise exception 'exam_not_found'; end if;
  if v_result = 'cancelled' then return; end if;
  if v_result <> 'pending' then raise exception 'exam_done'; end if;
  update dr_exams set result = 'cancelled' where id = p_exam;
  perform private.dr_forget_exam_reminders(p_exam, v_tenant);
end $$;

create function private.dr_stop_student(p_enrollment uuid, p_reason text, p_close_balance boolean)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_corrector();
  v_row dr_enrollments%rowtype;
  l record;
  x record;
begin
  if coalesce(char_length(btrim(p_reason)), 0) not between 3 and 200 then raise exception 'reason_required'; end if;
  v_row := private.dr_lock_enrollment(p_enrollment, v_tenant);
  if v_row.status = 'withdrawn' then return; end if;
  if v_row.status <> 'active' then raise exception 'enrollment_not_active'; end if;
  for l in select id, instructor_booking_id, vehicle_booking_id from dr_lessons where enrollment_id = p_enrollment and tenant_id = v_tenant and status = 'scheduled' and starts_at > now() for update loop
    update dr_lessons set status = 'cancelled', marked_at = now(), marked_by = auth.uid() where id = l.id;
    update bookings set status = 'cancelled' where tenant_id = v_tenant and id in (l.instructor_booking_id, l.vehicle_booking_id);
  end loop;
  for x in select id from dr_exams where enrollment_id = p_enrollment and tenant_id = v_tenant and result = 'pending' for update loop
    update dr_exams set result = 'cancelled' where id = x.id;
    perform private.dr_forget_exam_reminders(x.id, v_tenant);
  end loop;
  if coalesce(p_close_balance, false) and v_row.balance > 0 then
    insert into credit_ledger (tenant_id, customer_id, type, amount, note, ref_table, ref_id, user_id)
    values (v_tenant, v_row.customer_id, 'repayment', v_row.balance, 'closed, no money received', 'dr_enrollments', v_row.id, auth.uid());
    delete from dr_installments where enrollment_id = p_enrollment and paid = 0;
    update dr_installments set amount = paid where enrollment_id = p_enrollment and paid < amount;
    update dr_enrollments set fee = paid_total where id = p_enrollment;
  end if;
  update dr_enrollments set status = 'withdrawn', stopped_at = now(), stop_reason = btrim(p_reason) where id = p_enrollment;
end $$;

create function private.dr_resume_student(p_enrollment uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_corrector(); v_row dr_enrollments%rowtype;
begin
  v_row := private.dr_lock_enrollment(p_enrollment, v_tenant);
  if v_row.status = 'active' then return; end if;
  if v_row.status <> 'withdrawn' then raise exception 'enrollment_not_active'; end if;
  begin
    update dr_enrollments set status = 'active', stopped_at = null, stop_reason = null where id = p_enrollment;
  exception when unique_violation then raise exception 'already_enrolled'; end;
end $$;

create function private.dr_add_lessons(p_enrollment uuid, p_lessons int, p_amount numeric, p_due date, p_client_ref uuid)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_corrector();
  v_row dr_enrollments%rowtype;
  v_amount numeric := round(coalesce(p_amount, 0), 2);
  v_due date := coalesce(p_due, (now() at time zone 'Africa/Addis_Ababa')::date);
  v_id uuid;
begin
  if p_client_ref is null then raise exception 'bad_ref'; end if;
  if p_lessons is null or p_lessons not between 1 and 100 then raise exception 'bad_lessons'; end if;
  if v_amount < 0 or v_amount > 1000000 then raise exception 'bad_amount'; end if;
  v_row := private.dr_lock_enrollment(p_enrollment, v_tenant);
  select id into v_id from dr_extra_lessons where tenant_id = v_tenant and client_ref = p_client_ref;
  if found then return v_id; end if;
  if v_row.status <> 'active' then raise exception 'enrollment_not_active'; end if;
  insert into dr_extra_lessons (tenant_id, enrollment_id, lessons, amount, client_ref, created_by)
  values (v_tenant, p_enrollment, p_lessons, v_amount, p_client_ref, auth.uid()) returning id into v_id;
  update dr_enrollments set lessons_total = lessons_total + p_lessons, fee = fee + v_amount where id = p_enrollment;
  if v_amount > 0 then
    insert into credit_ledger (tenant_id, customer_id, type, amount, due_date, ref_table, ref_id, user_id)
    values (v_tenant, v_row.customer_id, 'debt', v_amount, v_due, 'dr_extra_lessons', v_id, auth.uid());
    insert into dr_installments (tenant_id, enrollment_id, seq, due_on, amount)
    values (v_tenant, p_enrollment, coalesce((select max(seq) from dr_installments where enrollment_id = p_enrollment), 0) + 1, v_due, v_amount);
  end if;
  return v_id;
end $$;

create function public.dr_cancel_payment(p_payment uuid, p_reason text) returns uuid language sql security invoker set search_path = public, private as
$$ select private.dr_cancel_payment(p_payment, p_reason) $$;
create function public.dr_move_exam(p_exam uuid, p_exam_on date, p_place text) returns void language sql security invoker set search_path = public, private as
$$ select private.dr_move_exam(p_exam, p_exam_on, p_place) $$;
create function public.dr_cancel_exam(p_exam uuid) returns void language sql security invoker set search_path = public, private as
$$ select private.dr_cancel_exam(p_exam) $$;
create function public.dr_stop_student(p_enrollment uuid, p_reason text, p_close_balance boolean) returns void language sql security invoker set search_path = public, private as
$$ select private.dr_stop_student(p_enrollment, p_reason, p_close_balance) $$;
create function public.dr_resume_student(p_enrollment uuid) returns void language sql security invoker set search_path = public, private as
$$ select private.dr_resume_student(p_enrollment) $$;
create function public.dr_add_lessons(p_enrollment uuid, p_lessons int, p_amount numeric, p_due date, p_client_ref uuid) returns uuid language sql security invoker set search_path = public, private as
$$ select private.dr_add_lessons(p_enrollment, p_lessons, p_amount, p_due, p_client_ref) $$;

do $$
declare f text;
begin
  revoke all on function private.dr_corrector() from public, anon;
  revoke all on function private.dr_forget_exam_reminders(uuid, uuid) from public, anon, authenticated;
  foreach f in array array['dr_cancel_payment(uuid,text)', 'dr_move_exam(uuid,date,text)', 'dr_cancel_exam(uuid)', 'dr_stop_student(uuid,text,boolean)',
                           'dr_resume_student(uuid)', 'dr_add_lessons(uuid,int,numeric,date,uuid)'] loop
    execute format('revoke all on function private.%s from public, anon', f);
    execute format('grant execute on function private.%s to authenticated', f);
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  -- An unpaid or held school cannot correct either (core_bill_03), nor write around it (hold policies).
  if to_regprocedure('private.apply_write_locks()') is not null then perform private.apply_write_locks(); end if;
  if to_regprocedure('private.apply_hold_policies()') is not null then perform private.apply_hold_policies(); end if;
end $$;

create or replace view public.dr_owner_summary with (security_invoker = true) as
with bounds as (
  select x.d as day,
         (x.d::timestamp at time zone 'Africa/Addis_Ababa') as t0,
         ((x.d + 1)::timestamp at time zone 'Africa/Addis_Ababa') as t1
    from (select (now() at time zone 'Africa/Addis_Ababa')::date as d) x
)
select t.id as tenant_id,
       b.day,
       coalesce(pa.n, 0)::integer as tx_count,
       (coalesce(pa.total, 0) - coalesce(ca.total, 0))::numeric(14,2) as sales_total,
       (coalesce(pa.cash, 0) - coalesce(ca.cash, 0))::numeric(14,2) as cash_total,
       0::numeric(14,2) as credit_total,
       coalesce(en.owed, 0)::numeric(14,2) as owed_total,
       coalesce(ex.n, 0)::integer as attention_count,
       jsonb_build_object(
         'telebirr_total', (coalesce(pa.telebirr, 0) - coalesce(ca.telebirr, 0))::numeric(14,2),
         'other_total', (coalesce(pa.other, 0) - coalesce(ca.other, 0))::numeric(14,2),
         'lessons_today', coalesce(le.n, 0),
         'lessons_attended_today', coalesce(le.attended, 0),
         'new_students_today', coalesce(en.new_today, 0),
         'active_students', coalesce(en.active, 0),
         'overdue_installments', coalesce(oi.n, 0),
         'cancelled_count', coalesce(ca.n, 0),
         'cancelled_total', coalesce(ca.total, 0)::numeric(14,2)
       ) as extra
  from public.tenants t
 cross join bounds b
  left join lateral (
    select count(*) as n, sum(p.amount) as total,
           sum(p.amount) filter (where p.method = 'cash') as cash,
           sum(p.amount) filter (where p.method = 'telebirr') as telebirr,
           sum(p.amount) filter (where p.method not in ('cash', 'telebirr')) as other
      from public.dr_payments p
     where p.tenant_id = t.id and p.created_at >= b.t0 and p.created_at < b.t1
  ) pa on true
  left join lateral (
    select count(*) as n, sum(c.amount) as total,
           sum(c.amount) filter (where c.method = 'cash') as cash,
           sum(c.amount) filter (where c.method = 'telebirr') as telebirr,
           sum(c.amount) filter (where c.method not in ('cash', 'telebirr')) as other
      from public.dr_payment_cancellations c
     where c.tenant_id = t.id and c.created_at >= b.t0 and c.created_at < b.t1
  ) ca on true
  left join lateral (
    select sum(greatest(e.balance, 0)) filter (where e.status <> 'withdrawn') as owed,
           count(*) filter (where e.status = 'active') as active,
           count(*) filter (where e.created_at >= b.t0 and e.created_at < b.t1) as new_today
      from public.dr_enrollments e
     where e.tenant_id = t.id
  ) en on true
  left join lateral (
    select count(*) as n from public.dr_exams x
     where x.tenant_id = t.id and x.result = 'pending' and x.exam_on between b.day and b.day + 7
  ) ex on true
  left join lateral (
    select count(*) filter (where l.status <> 'cancelled') as n,
           count(*) filter (where l.status = 'attended') as attended
      from public.dr_lessons l
     where l.tenant_id = t.id and l.starts_at >= b.t0 and l.starts_at < b.t1
  ) le on true
  left join lateral (
    select count(*) as n from public.dr_installments i
      join public.dr_enrollments e on e.id = i.enrollment_id and e.status <> 'withdrawn'
     where i.tenant_id = t.id and i.due_on < b.day and i.paid < i.amount
  ) oi on true
 where t.vertical = 'driving';

revoke all on public.dr_owner_summary from public, anon, authenticated;
grant select on public.dr_owner_summary to authenticated, service_role;
