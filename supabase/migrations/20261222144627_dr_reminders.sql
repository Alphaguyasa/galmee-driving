-- dr_reminders: SMS to students about tomorrow's lessons, an installment falling due and a coming exam.
--
-- * Off by default: SMS costs the school money, so an owner or manager switches each kind on (dr_reminder_settings).
-- * One message per student per evening: everything new for that student goes into the same SMS.
-- * Never twice for the same thing: dr_reminders holds one row per lesson day, installment and exam (and its date,
--   so a moved lesson day or exam is announced again).
-- * Amharic, with the Ethiopian date and the hour in both clocks ("ጠዋት 2:00 (08:00)").
-- * Runs every evening at 17:13 Addis time for every school that switched something on; the button in the app
--   (dr_queue_reminders) does the same for one school.

create table public.dr_reminder_settings (
  tenant_id uuid primary key default private.current_tenant() references public.tenants(id) on delete cascade,
  lessons boolean not null default false,
  installments boolean not null default false,
  exams boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.dr_reminder_settings enable row level security;
create policy dr_reminder_settings_sel on public.dr_reminder_settings for select to authenticated
  using (tenant_id = (select private.current_tenant()));
create policy dr_reminder_settings_ins on public.dr_reminder_settings for insert to authenticated
  with check (tenant_id = (select private.current_tenant()) and (select private.current_app_role()) in ('owner','manager'));
create policy dr_reminder_settings_upd on public.dr_reminder_settings for update to authenticated
  using (tenant_id = (select private.current_tenant()) and (select private.current_app_role()) in ('owner','manager'))
  with check (tenant_id = (select private.current_tenant()) and (select private.current_app_role()) in ('owner','manager'));
revoke all on public.dr_reminder_settings from anon, authenticated;
grant select, insert, update on public.dr_reminder_settings to authenticated;

create table public.dr_reminders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  enrollment_id uuid not null,
  kind text not null check (kind in ('lessons', 'installment', 'exam')),
  -- the student for lessons (one row per day), else the installment or the exam
  ref_id uuid not null,
  for_day date not null,
  notification_id uuid references public.notifications(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (tenant_id, enrollment_id) references public.dr_enrollments(tenant_id, id),
  unique (kind, ref_id, for_day)
);
create index dr_reminders_enrollment_idx on public.dr_reminders (tenant_id, enrollment_id, created_at desc);
create index dr_reminders_notification_idx on public.dr_reminders (notification_id);
alter table public.dr_reminders enable row level security;
create policy dr_reminders_sel on public.dr_reminders for select to authenticated
  using (tenant_id = (select private.current_tenant()));
revoke all on public.dr_reminders from anon, authenticated;
grant select on public.dr_reminders to authenticated;

-- 08:00 Addis time is 2 o'clock in the morning on the Ethiopian clock.
create function private.dr_eth_hour_am(p_at timestamptz) returns text
language sql immutable set search_path = '' as $$
  with t as (select extract(hour from p_at at time zone 'Africa/Addis_Ababa')::int as h, to_char(p_at at time zone 'Africa/Addis_Ababa', 'MI') as m)
  select case when h between 6 and 11 then 'ጠዋት' when h between 12 and 17 then 'ከሰዓት' else 'ማታ' end
    || ' ' || case when (h + 6) % 12 = 0 then 12 else (h + 6) % 12 end || ':' || m
    || ' (' || lpad(h::text, 2, '0') || ':' || m || ')'
  from t
$$;
revoke all on function private.dr_eth_hour_am(timestamptz) from public, anon, authenticated;

-- One school, one evening. Returns the number of messages queued.
create function private.dr_queue_reminders_for(p_tenant uuid, p_today date) returns int
language plpgsql security definer set search_path = public, private as $$
declare
  s dr_reminder_settings; v_school text; r record; v_to text; v_id uuid; v_n int := 0;
begin
  select * into s from dr_reminder_settings where tenant_id = p_tenant;
  if not found or not (s.lessons or s.installments or s.exams) then return 0; end if;
  -- Two runs at the same moment (the button and the evening job) must not both send.
  perform pg_advisory_xact_lock(hashtextextended('dr_reminders:' || p_tenant::text, 0));
  select name into v_school from tenants where id = p_tenant;

  for r in
    with due as (
      select l.enrollment_id, 'lessons' as kind, l.enrollment_id as ref_id, p_today + 1 as for_day, 1 as ord,
             'ነገ ትምህርት አለዎት፦ ' || string_agg(private.dr_eth_hour_am(l.starts_at), '፣ ' order by l.starts_at) as part
        from dr_lessons l
       where s.lessons and l.tenant_id = p_tenant and l.status = 'scheduled'
         and (l.starts_at at time zone 'Africa/Addis_Ababa')::date = p_today + 1
       group by l.enrollment_id
      union all
      select i.enrollment_id, 'installment', i.id, i.due_on, 2,
             'ክፍያ ብር ' || to_char(i.amount - i.paid, 'FM999,999,990.00') || ' እስከ ' || private.dr_eth_date_am(i.due_on)
        from dr_installments i
       where s.installments and i.tenant_id = p_tenant and i.paid < i.amount and i.due_on between p_today and p_today + 3
      union all
      select x.enrollment_id, 'exam', x.id, x.exam_on, 3,
             case x.kind when 'theory' then 'የቲዎሪ' else 'የተግባር' end || ' ፈተና ' || private.dr_eth_date_am(x.exam_on) || coalesce('፣ ' || nullif(btrim(x.place), ''), '')
        from dr_exams x
       where s.exams and x.tenant_id = p_tenant and x.result = 'pending' and x.exam_on between p_today + 1 and p_today + 3
    )
    select d.enrollment_id, c.phone, string_agg(d.part, '። ' order by d.ord, d.for_day) as body,
           jsonb_agg(jsonb_build_object('kind', d.kind, 'ref', d.ref_id, 'day', d.for_day)) as items
      from due d
      join dr_enrollments e on e.id = d.enrollment_id and e.tenant_id = p_tenant and e.status <> 'withdrawn'
      join customers c on c.id = e.customer_id
     where not exists (select 1 from dr_reminders m where m.kind = d.kind and m.ref_id = d.ref_id and m.for_day = d.for_day)
     group by d.enrollment_id, c.phone
  loop
    v_to := regexp_replace(coalesce(r.phone, ''), '[^0-9+]', '', 'g');
    if v_to !~ '^\+?[0-9]{9,15}$' then continue; end if;
    v_id := private.bot_queue_notification(p_tenant, 'sms', v_to, left(v_school || '፦ ' || r.body || '።', 600), 'transactional', 'student');
    insert into dr_reminders (tenant_id, enrollment_id, kind, ref_id, for_day, notification_id)
      select p_tenant, r.enrollment_id, i ->> 'kind', (i ->> 'ref')::uuid, (i ->> 'day')::date, v_id from jsonb_array_elements(r.items) i;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;
revoke all on function private.dr_queue_reminders_for(uuid, date) from public, anon, authenticated;

create function private.dr_queue_reminders_all() returns int
language plpgsql security definer set search_path = public, private as $$
declare t uuid; v_n int := 0;
begin
  for t in select s.tenant_id from dr_reminder_settings s join tenants n on n.id = s.tenant_id and n.status in ('active', 'trial') where s.lessons or s.installments or s.exams loop
    v_n := v_n + private.dr_queue_reminders_for(t, (now() at time zone 'Africa/Addis_Ababa')::date);
  end loop;
  return v_n;
end $$;
revoke all on function private.dr_queue_reminders_all() from public, anon, authenticated;

-- The button: this school's reminders now. Owners and managers.
create function private.dr_queue_reminders() returns int
language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_manager();
begin
  return private.dr_queue_reminders_for(v_tenant, (now() at time zone 'Africa/Addis_Ababa')::date);
end $$;
create function public.dr_queue_reminders() returns int
language sql security invoker set search_path = public, private as $$ select private.dr_queue_reminders() $$;
revoke all on function private.dr_queue_reminders() from public, anon;
revoke all on function public.dr_queue_reminders() from public, anon;
grant execute on function private.dr_queue_reminders() to authenticated;
grant execute on function public.dr_queue_reminders() to authenticated;

-- 14:13 UTC = 17:13 in Addis Ababa. (No cron on a local test database.)
do $cron$ begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.schedule('dr-reminders', '13 14 * * *', 'select private.dr_queue_reminders_all()');
  end if;
end $cron$;
