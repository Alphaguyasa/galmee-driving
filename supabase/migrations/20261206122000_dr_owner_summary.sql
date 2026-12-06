-- dr_owner_summary: the driving school's row of the owner-summary contract (E3 step 12), read by the Telegram
-- bot's /today and /owed. One row per driving-school tenant the caller can see (security_invoker), for today in
-- Africa/Addis_Ababa.
--   tx_count / sales_total = fee payments taken today and their total
--   cash_total             = of which cash
--   credit_total           = 0 (no credit sales)
--   owed_total             = unpaid fees of active students
--   attention_count        = exams in the next 7 days (today included) still pending
--   extra                  = telebirr_total, other_total, lessons_today, lessons_attended_today, new_students_today,
--                            active_students, overdue_installments
-- Figures only: no student names, phones or ID numbers cross this view.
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
       coalesce(pa.total, 0)::numeric(14,2) as sales_total,
       coalesce(pa.cash, 0)::numeric(14,2) as cash_total,
       0::numeric(14,2) as credit_total,
       coalesce(en.owed, 0)::numeric(14,2) as owed_total,
       coalesce(ex.n, 0)::integer as attention_count,
       jsonb_build_object(
         'telebirr_total', coalesce(pa.telebirr, 0)::numeric(14,2),
         'other_total', coalesce(pa.other, 0)::numeric(14,2),
         'lessons_today', coalesce(le.n, 0),
         'lessons_attended_today', coalesce(le.attended, 0),
         'new_students_today', coalesce(en.new_today, 0),
         'active_students', coalesce(en.active, 0),
         'overdue_installments', coalesce(oi.n, 0)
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
    select sum(greatest(e.balance, 0)) filter (where e.status = 'active') as owed,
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
     where i.tenant_id = t.id and i.due_on < b.day and i.paid < i.amount
  ) oi on true
 where t.vertical = 'driving';

revoke all on public.dr_owner_summary from public, anon, authenticated;
grant select on public.dr_owner_summary to authenticated, service_role;
