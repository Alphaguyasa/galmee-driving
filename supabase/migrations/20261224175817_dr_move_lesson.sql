-- dr_move_lesson: a lesson gets another time, instructor or car. Until now it had to be cancelled and booked again: two steps
-- that can end with no lesson at all when the second one is refused, and with "no lessons left" when the course is fully booked.
-- One step now, for one lesson; the app uses it to hand out the day of an instructor who is ill or a car that broke down.
--
-- What is given is how the lesson will be (no car: null). It keeps its length, its student and its number. Only a lesson that nobody
-- marked yet can be moved, and never to a time that has passed. Everybody who may book may move. Each move is kept in
-- dr_lesson_moves. A reminder SMS that has not left yet is written again with the new time.
-- No existing object is changed.

create table public.dr_lesson_moves (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  lesson_id uuid not null,
  old_starts_at timestamptz not null, new_starts_at timestamptz not null,
  old_instructor_id uuid not null, new_instructor_id uuid not null,
  old_vehicle_id uuid, new_vehicle_id uuid,
  moved_by uuid default auth.uid(),
  moved_by_name text,
  moved_at timestamptz not null default now(),
  foreign key (tenant_id, lesson_id) references public.dr_lessons(tenant_id, id) on delete cascade,
  foreign key (tenant_id, old_instructor_id) references public.dr_instructors(tenant_id, id),
  foreign key (tenant_id, new_instructor_id) references public.dr_instructors(tenant_id, id),
  foreign key (tenant_id, old_vehicle_id) references public.dr_vehicles(tenant_id, id),
  foreign key (tenant_id, new_vehicle_id) references public.dr_vehicles(tenant_id, id)
);
create index dr_lesson_moves_lesson_idx on public.dr_lesson_moves (tenant_id, lesson_id, moved_at);
create index dr_lesson_moves_old_instructor_idx on public.dr_lesson_moves (tenant_id, old_instructor_id);
create index dr_lesson_moves_new_instructor_idx on public.dr_lesson_moves (tenant_id, new_instructor_id);
create index dr_lesson_moves_old_vehicle_idx on public.dr_lesson_moves (tenant_id, old_vehicle_id);
create index dr_lesson_moves_new_vehicle_idx on public.dr_lesson_moves (tenant_id, new_vehicle_id);
alter table public.dr_lesson_moves enable row level security;
revoke all on public.dr_lesson_moves from anon, authenticated;
grant select on public.dr_lesson_moves to authenticated;
create policy dr_lesson_moves_sel on public.dr_lesson_moves for select to authenticated using (tenant_id = (select private.current_tenant()));

-- Takes back reminders about this student's lessons on these days that have not left yet; one message can carry an exam or an
-- installment too, so everything in it is forgotten and the next run writes it again.
create function private.dr_forget_lesson_reminders(p_enrollment uuid, p_days date[], p_tenant uuid) returns void
language plpgsql set search_path = public, private as $$
declare v_ids uuid[];
begin
  with waiting as (
    select n.id from notifications n
     where n.tenant_id = p_tenant and n.status = 'queued' and n.claimed_until is null
       and n.id in (select notification_id from dr_reminders where tenant_id = p_tenant and kind = 'lessons' and ref_id = p_enrollment and for_day = any (p_days))
     for update
  ), gone as (
    update notifications n set status = 'skipped' from waiting w where n.id = w.id returning n.id
  )
  select coalesce(array_agg(id), '{}') into v_ids from gone;
  delete from dr_reminders where tenant_id = p_tenant and notification_id = any (v_ids);
end $$;
revoke all on function private.dr_forget_lesson_reminders(uuid, date[], uuid) from public, anon, authenticated;

create function private.dr_move_lesson(p_lesson uuid, p_starts_at timestamptz, p_instructor uuid, p_vehicle uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_require_tenant();
  l dr_lessons%rowtype;
  v_end timestamptz;
  v_customer uuid;
  v_vb uuid;
begin
  if p_starts_at is null then raise exception 'bad_date'; end if;
  -- The student first, like booking does: two people can not move and book for the same student at once.
  select enrollment_id into l.enrollment_id from dr_lessons where id = p_lesson and tenant_id = v_tenant;
  if not found then raise exception 'lesson_not_found'; end if;
  v_customer := (private.dr_lock_enrollment(l.enrollment_id, v_tenant)).customer_id;
  select * into l from dr_lessons where id = p_lesson and tenant_id = v_tenant for update;
  if l.status <> 'scheduled' then raise exception 'lesson_marked'; end if;
  if l.starts_at = p_starts_at and l.instructor_id = p_instructor and l.vehicle_id is not distinct from p_vehicle then return; end if;
  if p_starts_at <> l.starts_at and p_starts_at < now() then raise exception 'lesson_past'; end if;
  if l.ends_at < now() and p_starts_at = l.starts_at then raise exception 'lesson_past'; end if;
  if p_instructor <> l.instructor_id or p_instructor is null then
    if not exists (select 1 from dr_instructors where id = p_instructor and tenant_id = v_tenant and active) then raise exception 'instructor_not_found'; end if;
  end if;
  if p_vehicle is not null and p_vehicle is distinct from l.vehicle_id then
    if not exists (select 1 from dr_vehicles where id = p_vehicle and tenant_id = v_tenant and active) then raise exception 'vehicle_not_found'; end if;
  end if;
  v_end := p_starts_at + (l.ends_at - l.starts_at);
  if exists (
    select 1 from dr_lessons where enrollment_id = l.enrollment_id and id <> l.id and status = 'scheduled'
    and tstzrange(starts_at, ends_at) && tstzrange(p_starts_at, v_end)
  ) then raise exception 'student_busy'; end if;

  begin
    update bookings set resource_id = p_instructor, starts_at = p_starts_at, ends_at = v_end where id = l.instructor_booking_id and tenant_id = v_tenant;
  exception when exclusion_violation then raise exception 'instructor_busy'; end;
  v_vb := l.vehicle_booking_id;
  begin
    if p_vehicle is null then
      if v_vb is not null then update bookings set status = 'cancelled' where id = v_vb and tenant_id = v_tenant; end if;
      v_vb := null;
    elsif v_vb is null then
      insert into bookings(tenant_id, resource_type, resource_id, customer_id, starts_at, ends_at)
      values (v_tenant, 'dr_vehicle', p_vehicle, v_customer, p_starts_at, v_end) returning id into v_vb;
    else
      update bookings set resource_id = p_vehicle, starts_at = p_starts_at, ends_at = v_end where id = v_vb and tenant_id = v_tenant;
    end if;
  exception when exclusion_violation then raise exception 'vehicle_busy'; end;

  update dr_lessons set starts_at = p_starts_at, ends_at = v_end, instructor_id = p_instructor, vehicle_id = p_vehicle, vehicle_booking_id = v_vb where id = l.id;
  insert into dr_lesson_moves(tenant_id, lesson_id, old_starts_at, new_starts_at, old_instructor_id, new_instructor_id, old_vehicle_id, new_vehicle_id, moved_by_name)
  values (v_tenant, l.id, l.starts_at, p_starts_at, l.instructor_id, p_instructor, l.vehicle_id, p_vehicle, (select full_name from profiles where user_id = auth.uid()));
  if p_starts_at <> l.starts_at then
    perform private.dr_forget_lesson_reminders(l.enrollment_id, array[(l.starts_at at time zone 'Africa/Addis_Ababa')::date, (p_starts_at at time zone 'Africa/Addis_Ababa')::date], v_tenant);
  end if;
end $$;
revoke all on function private.dr_move_lesson(uuid, timestamptz, uuid, uuid) from public, anon;
grant execute on function private.dr_move_lesson(uuid, timestamptz, uuid, uuid) to authenticated;
create function public.dr_move_lesson(p_lesson uuid, p_starts_at timestamptz, p_instructor uuid, p_vehicle uuid default null)
returns void language sql security invoker set search_path = public, private as $$ select private.dr_move_lesson(p_lesson, p_starts_at, p_instructor, p_vehicle) $$;
revoke all on function public.dr_move_lesson(uuid, timestamptz, uuid, uuid) from public, anon;
grant execute on function public.dr_move_lesson(uuid, timestamptz, uuid, uuid) to authenticated;

-- The read-only rules of an unpaid school cover the new table too.
do $$ begin
  if to_regprocedure('private.apply_write_locks()') is not null then perform private.apply_write_locks(); end if;
  if to_regprocedure('private.apply_hold_policies()') is not null then perform private.apply_hold_policies(); end if;
end $$;
