-- dr_exam_readiness: exam-day checklist (spec DR1 steps 1-3).
-- Each school keeps a list of what the transport office wants before an exam; every student
-- booked for an exam is checked against it: papers from dr_documents, "fee paid" and "18 on exam
-- day" computed, the rest ticked by hand. A missing item can be waived only with a note.
-- One SMS per exam lists what a student still has to bring.
-- Only dr_ objects; the one core call is private.bot_queue_notification (core_bot_12).

-- Birth date, needed for the age rule. Nullable: old students simply show "no birth date".
alter table public.dr_enrollments add column birth_on date;
alter table public.dr_enrollments add constraint dr_enrollments_birth_on_check
  check (birth_on is null or (birth_on > date '1900-01-01' and birth_on < start_on));

create table public.dr_exam_requirements (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 80),
  name_am text check (name_am is null or length(name_am) <= 80),
  name_om text check (name_om is null or length(name_om) <= 80),
  kind text not null check (kind in ('document', 'computed', 'manual')),
  document_kind text check (document_kind in ('id_card', 'photo', 'medical', 'education')),
  computed_rule text check (computed_rule in ('balance_zero', 'age_18')),
  seed_key text,
  sort int not null default 100 check (sort between 0 and 10000),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint dr_exam_requirements_shape check (
    (kind = 'document' and document_kind is not null and computed_rule is null)
    or (kind = 'computed' and computed_rule is not null and document_kind is null)
    or (kind = 'manual' and document_kind is null and computed_rule is null)
  ),
  unique (tenant_id, seed_key)
);
create index dr_exam_requirements_tenant_idx on public.dr_exam_requirements (tenant_id, sort);

create table public.dr_exam_checks (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  exam_id uuid not null references public.dr_exams(id) on delete cascade,
  requirement_id uuid not null references public.dr_exam_requirements(id) on delete cascade,
  state text not null check (state in ('ok', 'waived')),
  note text check (note is null or length(note) <= 200),
  checked_by uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  constraint dr_exam_checks_waiver_note check (state <> 'waived' or length(btrim(coalesce(note, ''))) >= 2),
  unique (exam_id, requirement_id)
);
create index dr_exam_checks_tenant_idx on public.dr_exam_checks (tenant_id);
create index dr_exam_checks_requirement_idx on public.dr_exam_checks (requirement_id);

-- One reminder per exam, so pressing the button twice sends nothing new.
create table public.dr_exam_nudges (
  exam_id uuid primary key references public.dr_exams(id) on delete cascade,
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  notification_id uuid,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index dr_exam_nudges_tenant_idx on public.dr_exam_nudges (tenant_id);

alter table public.dr_exam_requirements enable row level security;
alter table public.dr_exam_checks enable row level security;
alter table public.dr_exam_nudges enable row level security;

-- Members read; every write goes through the RPCs below.
create policy dr_exam_requirements_sel on public.dr_exam_requirements for select to authenticated
  using (tenant_id = (select private.current_tenant()));
create policy dr_exam_checks_sel on public.dr_exam_checks for select to authenticated
  using (tenant_id = (select private.current_tenant()));
create policy dr_exam_nudges_sel on public.dr_exam_nudges for select to authenticated
  using (tenant_id = (select private.current_tenant()));
revoke insert, update, delete on public.dr_exam_requirements, public.dr_exam_checks, public.dr_exam_nudges from anon, authenticated;
revoke all on public.dr_exam_requirements, public.dr_exam_checks, public.dr_exam_nudges from anon;
grant select on public.dr_exam_requirements, public.dr_exam_checks, public.dr_exam_nudges to authenticated;

-- Ethiopian date as Amharic text ("ኅዳር 12, 2019"), for the SMS. Same algorithm as the app.
create function private.dr_eth_date_am(p_day date) returns text
language sql immutable set search_path = public, private as $$
  with j as (select to_char(p_day, 'J')::int - 1723856 as d),
       r as (select d, ((d % 1461) + 1461) % 1461 as r from j),
       n as (select d, r, (r % 365) + 365 * (r / 1460) as n from r)
  select (array['መስከረም','ጥቅምት','ኅዳር','ታኅሣሥ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜ'])[n / 30 + 1]
    || ' ' || (n % 30 + 1) || ', ' || (4 * floor(d / 1461.0)::int + r / 365 - r / 1460)
  from n
$$;
revoke all on function private.dr_eth_date_am(date) from public, anon;
grant execute on function private.dr_eth_date_am(date) to authenticated;

-- The standard list most offices ask for. Idempotent: a school that renamed or turned off an item keeps its change.
create function private.dr_seed_exam_requirements(p_tenant uuid) returns void
language sql security definer set search_path = public, private as $$
  insert into dr_exam_requirements (tenant_id, seed_key, name, name_am, name_om, kind, document_kind, computed_rule, sort)
  values
    (p_tenant, 'id_card', 'Kebele ID copy', 'የቀበሌ መታወቂያ ኮፒ', 'Koppii waraqaa eenyummaa', 'document', 'id_card', null, 10),
    (p_tenant, 'medical', 'Medical certificate', 'የሕክምና ማስረጃ', 'Ragaa fayyaa', 'document', 'medical', null, 20),
    (p_tenant, 'photo', 'Passport photos (2)', 'ፓስፖርት ፎቶ (2)', 'Suuraa paaspoortii (2)', 'document', 'photo', null, 30),
    (p_tenant, 'eye_test', 'Eye test', 'የዓይን ምርመራ', 'Qorannoo ijaa', 'manual', null, null, 40),
    (p_tenant, 'paid', 'Fee fully paid', 'ክፍያ ተጠናቋል', 'Kaffaltiin guutuu', 'computed', null, 'balance_zero', 50),
    (p_tenant, 'age_18', '18 or older on exam day', 'በፈተና ቀን 18 ዓመት የሞላው', 'Guyyaa qormaataa waggaa 18 ol', 'computed', null, 'age_18', 60)
  on conflict (tenant_id, seed_key) do nothing
$$;
revoke all on function private.dr_seed_exam_requirements(uuid) from public, anon, authenticated;

-- Existing driving schools get the list now; new schools get it the first time they open readiness.
select private.dr_seed_exam_requirements(t.id) from public.tenants t where t.vertical = 'driving';

create function private.dr_require_manager() returns uuid
language plpgsql stable set search_path = public, private as $$
declare v uuid := private.dr_require_tenant();
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  return v;
end $$;
revoke all on function private.dr_require_manager() from public, anon;
grant execute on function private.dr_require_manager() to authenticated;

-- Add (p_id null) or change a requirement. Owners and managers.
create function private.dr_save_requirement(
  p_id uuid, p_name text, p_name_am text, p_name_om text, p_kind text, p_document_kind text, p_computed_rule text, p_sort int
) returns uuid language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_manager(); v uuid;
begin
  perform private.dr_seed_exam_requirements(v_tenant);
  if p_name is null or length(btrim(p_name)) < 2 or length(p_name) > 80 then raise exception 'name_required'; end if;
  if p_kind not in ('document', 'computed', 'manual') then raise exception 'bad_requirement'; end if;
  if (p_kind = 'document') <> (p_document_kind is not null) or (p_kind = 'computed') <> (p_computed_rule is not null) then
    raise exception 'bad_requirement';
  end if;
  if p_id is null then
    insert into dr_exam_requirements (tenant_id, name, name_am, name_om, kind, document_kind, computed_rule, sort)
      values (v_tenant, btrim(p_name), nullif(btrim(p_name_am), ''), nullif(btrim(p_name_om), ''), p_kind, p_document_kind, p_computed_rule, coalesce(p_sort, 100))
      returning id into v;
  else
    update dr_exam_requirements
       set name = btrim(p_name), name_am = nullif(btrim(p_name_am), ''), name_om = nullif(btrim(p_name_om), ''),
           kind = p_kind, document_kind = p_document_kind, computed_rule = p_computed_rule, sort = coalesce(p_sort, sort)
     where id = p_id and tenant_id = v_tenant
     returning id into v;
    if v is null then raise exception 'requirement_not_found'; end if;
  end if;
  return v;
end $$;

-- Turn a requirement off (it leaves the grid; old ticks stay) or back on. Owners and managers.
create function private.dr_toggle_requirement(p_id uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_manager();
begin
  update dr_exam_requirements set active = coalesce(p_active, false) where id = p_id and tenant_id = v_tenant;
  if not found then raise exception 'requirement_not_found'; end if;
end $$;

-- Readiness of up to 200 exams: one row per exam x active requirement. Any role of the school.
-- state: ok | missing | waived. auto = decided by the app's own data (papers, money, birth date).
-- reason: 'no_birth_date' when the age rule cannot be checked.
create function private.dr_exam_readiness(p_exams uuid[])
returns table (exam_id uuid, enrollment_id uuid, requirement_id uuid, state text, auto boolean, note text, reason text)
language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_tenant();
begin
  if p_exams is null or cardinality(p_exams) = 0 then return; end if;
  if cardinality(p_exams) > 200 then raise exception 'too_many'; end if;
  perform private.dr_seed_exam_requirements(v_tenant);
  return query
  with x as (
    select e.id, e.enrollment_id, e.exam_on, en.balance, en.birth_on
      from dr_exams e join dr_enrollments en on en.id = e.enrollment_id and en.tenant_id = v_tenant
     where e.tenant_id = v_tenant and e.id = any (p_exams)
  ), base as (
    select x.id as exam_id, x.enrollment_id, q.id as requirement_id, q.kind, c.state as check_state, c.note as check_note,
      case
        when q.kind = 'document' then exists (
          select 1 from dr_documents d where d.enrollment_id = x.enrollment_id and d.tenant_id = v_tenant and d.kind = q.document_kind)
        when q.computed_rule = 'balance_zero' then x.balance <= 0
        when q.computed_rule = 'age_18' then x.birth_on is not null and x.birth_on + interval '18 years' <= x.exam_on
        else coalesce(c.state = 'ok', false)
      end as met,
      (q.computed_rule = 'age_18' and x.birth_on is null) as no_birth
    from x
    cross join dr_exam_requirements q
    left join dr_exam_checks c on c.exam_id = x.id and c.requirement_id = q.id
    where q.tenant_id = v_tenant and q.active
  )
  select b.exam_id, b.enrollment_id, b.requirement_id,
         case when b.met then 'ok' when b.check_state = 'waived' then 'waived' else 'missing' end,
         b.kind <> 'manual',
         case when not b.met and b.check_state = 'waived' then b.check_note end,
         case when not b.met and b.no_birth then 'no_birth_date' end
    from base b;
end $$;

-- Tick a hand-checked item, waive any item (note required), or clear it again (p_state 'missing').
-- Papers, money and age cannot be ticked ok by hand: the paper must be received, the fee paid.
-- Any role of the school (the desk does this at the window).
create function private.dr_set_check(p_exam uuid, p_requirement uuid, p_state text, p_note text)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_tenant(); v_kind text; v_result text;
begin
  if p_state not in ('ok', 'waived', 'missing') then raise exception 'bad_status'; end if;
  select result into v_result from dr_exams where id = p_exam and tenant_id = v_tenant;
  if not found then raise exception 'exam_not_found'; end if;
  if v_result <> 'pending' then raise exception 'exam_done'; end if;
  select kind into v_kind from dr_exam_requirements where id = p_requirement and tenant_id = v_tenant;
  if not found then raise exception 'requirement_not_found'; end if;
  if p_state = 'missing' then
    delete from dr_exam_checks where exam_id = p_exam and requirement_id = p_requirement and tenant_id = v_tenant;
    return;
  end if;
  if p_state = 'ok' and v_kind <> 'manual' then raise exception 'auto_requirement'; end if;
  if p_state = 'waived' and length(btrim(coalesce(p_note, ''))) < 2 then raise exception 'note_required'; end if;
  insert into dr_exam_checks (tenant_id, exam_id, requirement_id, state, note, checked_by)
    values (v_tenant, p_exam, p_requirement, p_state, case when p_state = 'waived' then left(btrim(p_note), 200) end, auth.uid())
    on conflict (exam_id, requirement_id) do update
      set state = excluded.state, note = excluded.note, checked_by = excluded.checked_by, updated_at = now();
end $$;

-- One SMS per pending exam whose student still misses something and has a phone; never twice for
-- the same exam. Returns how many were queued. Owners and managers.
create function private.dr_queue_exam_nudges(p_exams uuid[]) returns int
language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_manager(); v_school text; r record; v_n int := 0; v_to text; v_id uuid;
begin
  if p_exams is null or cardinality(p_exams) = 0 then return 0; end if;
  if cardinality(p_exams) > 200 then raise exception 'too_many'; end if;
  select name into v_school from tenants where id = v_tenant;
  for r in
    select e.id, e.exam_on, c.phone,
           string_agg(coalesce(q.name_am, q.name), '፣ ' order by q.sort, q.name) as items
      from private.dr_exam_readiness(p_exams) rd
      join dr_exams e on e.id = rd.exam_id and e.tenant_id = v_tenant
      join dr_enrollments en on en.id = e.enrollment_id
      join customers c on c.id = en.customer_id
      join dr_exam_requirements q on q.id = rd.requirement_id
     where rd.state = 'missing' and e.result = 'pending' and e.exam_on >= (now() at time zone 'Africa/Addis_Ababa')::date
       and not exists (select 1 from dr_exam_nudges n where n.exam_id = e.id)
     group by e.id, e.exam_on, c.phone
  loop
    v_to := regexp_replace(coalesce(r.phone, ''), '[^0-9+]', '', 'g');
    if v_to !~ '^\+?[0-9]{9,15}$' then continue; end if;
    v_id := private.bot_queue_notification(
      v_tenant, 'sms', v_to,
      left(v_school || '፦ ለ' || private.dr_eth_date_am(r.exam_on) || ' ፈተና እባክዎ ይዘው ይምጡ፦ ' || r.items, 600),
      'transactional', 'student');
    insert into dr_exam_nudges (exam_id, tenant_id, notification_id) values (r.id, v_tenant, v_id);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

-- Record or correct a student's birth date (any role of the school). Null clears it.
create function private.dr_set_birth_date(p_enrollment uuid, p_birth_on date) returns void
language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.dr_require_tenant(); v_start date;
begin
  select start_on into v_start from dr_enrollments where id = p_enrollment and tenant_id = v_tenant for update;
  if not found then raise exception 'enrollment_not_found'; end if;
  if p_birth_on is not null and (p_birth_on <= date '1900-01-01' or p_birth_on >= v_start) then raise exception 'bad_date'; end if;
  update dr_enrollments set birth_on = p_birth_on where id = p_enrollment and tenant_id = v_tenant;
end $$;

-- Public wrappers (invoker) and grants.
create function public.dr_set_birth_date(p_enrollment uuid, p_birth_on date) returns void
language sql security invoker set search_path = public, private as $$ select private.dr_set_birth_date(p_enrollment, p_birth_on) $$;
create function public.dr_save_requirement(
  p_id uuid, p_name text, p_name_am text, p_name_om text, p_kind text, p_document_kind text default null, p_computed_rule text default null, p_sort int default null
) returns uuid language sql security invoker set search_path = public, private as $$
  select private.dr_save_requirement(p_id, p_name, p_name_am, p_name_om, p_kind, p_document_kind, p_computed_rule, p_sort) $$;
create function public.dr_toggle_requirement(p_id uuid, p_active boolean) returns void
language sql security invoker set search_path = public, private as $$ select private.dr_toggle_requirement(p_id, p_active) $$;
create function public.dr_exam_readiness(p_exams uuid[])
returns table (exam_id uuid, enrollment_id uuid, requirement_id uuid, state text, auto boolean, note text, reason text)
language sql security invoker set search_path = public, private as $$ select * from private.dr_exam_readiness(p_exams) $$;
create function public.dr_set_check(p_exam uuid, p_requirement uuid, p_state text, p_note text default null) returns void
language sql security invoker set search_path = public, private as $$ select private.dr_set_check(p_exam, p_requirement, p_state, p_note) $$;
create function public.dr_queue_exam_nudges(p_exams uuid[]) returns int
language sql security invoker set search_path = public, private as $$ select private.dr_queue_exam_nudges(p_exams) $$;

revoke all on function private.dr_set_birth_date(uuid, date) from public, anon;
revoke all on function public.dr_set_birth_date(uuid, date) from public, anon;
grant execute on function private.dr_set_birth_date(uuid, date) to authenticated;
grant execute on function public.dr_set_birth_date(uuid, date) to authenticated;
revoke all on function private.dr_save_requirement(uuid, text, text, text, text, text, text, int) from public, anon;
revoke all on function private.dr_toggle_requirement(uuid, boolean) from public, anon;
revoke all on function private.dr_exam_readiness(uuid[]) from public, anon;
revoke all on function private.dr_set_check(uuid, uuid, text, text) from public, anon;
revoke all on function private.dr_queue_exam_nudges(uuid[]) from public, anon;
revoke all on function public.dr_save_requirement(uuid, text, text, text, text, text, text, int) from public, anon;
revoke all on function public.dr_toggle_requirement(uuid, boolean) from public, anon;
revoke all on function public.dr_exam_readiness(uuid[]) from public, anon;
revoke all on function public.dr_set_check(uuid, uuid, text, text) from public, anon;
revoke all on function public.dr_queue_exam_nudges(uuid[]) from public, anon;
grant execute on function private.dr_save_requirement(uuid, text, text, text, text, text, text, int) to authenticated;
grant execute on function private.dr_toggle_requirement(uuid, boolean) to authenticated;
grant execute on function private.dr_exam_readiness(uuid[]) to authenticated;
grant execute on function private.dr_set_check(uuid, uuid, text, text) to authenticated;
grant execute on function private.dr_queue_exam_nudges(uuid[]) to authenticated;
grant execute on function public.dr_save_requirement(uuid, text, text, text, text, text, text, int) to authenticated;
grant execute on function public.dr_toggle_requirement(uuid, boolean) to authenticated;
grant execute on function public.dr_exam_readiness(uuid[]) to authenticated;
grant execute on function public.dr_set_check(uuid, uuid, text, text) to authenticated;
grant execute on function public.dr_queue_exam_nudges(uuid[]) to authenticated;
