-- Test for 20261224210000_dr_move_lesson.sql (run after it). Always rolls back; prints RESULTS: ...
do $test$
declare
  ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid(); uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  today date := (now() at time zone 'Africa/Addis_Ababa')::date; t0 timestamptz := ((today + 2)::text || ' 09:00+03')::timestamptz;
  c uuid; e1 uuid; e2 uuid; i1 uuid; i2 uuid; i3 uuid; v1 uuid; v2 uuid; l1 uuid; l2 uuid; l3 uuid; nid uuid; n int; v text; res text := '';
begin
  insert into public.tenants(id, name, vertical) values (ta, 'School A', 'driving'), (tb, 'School B', 'driving');
  insert into auth.users(id, aud, role, email) values (uo, 'authenticated', 'authenticated', 'mv-o@test.invalid'), (us, 'authenticated', 'authenticated', 'mv-s@test.invalid'), (ub, 'authenticated', 'authenticated', 'mv-b@test.invalid');
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Clerk', 'staff'), (ub, tb, 'B owner', 'owner');
  insert into public.dr_courses(tenant_id, name, lessons_total, lesson_minutes, fee) values (ta, 'Automobile', 2, 90, 0) returning id into c;
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Girma') returning id into i1;
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Hana') returning id into i2;
  insert into public.dr_instructors(tenant_id, name, active) values (ta, 'Left', false) returning id into i3;
  insert into public.dr_vehicles(tenant_id, plate) values (ta, 'AA 1') returning id into v1;
  insert into public.dr_vehicles(tenant_id, plate) values (ta, 'AA 2') returning id into v2;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  e1 := public.dr_enroll('Liya', '0911810002', c, today, null, null, 0, 'cash', 0, null, gen_random_uuid());
  e2 := public.dr_enroll('Musa', '0911810003', c, today, null, null, 0, 'cash', 0, null, gen_random_uuid());
  l1 := public.dr_book_lesson(e1, i1, v1, t0, gen_random_uuid());
  l2 := public.dr_book_lesson(e1, i1, v1, t0 + interval '1 day', gen_random_uuid());
  l3 := public.dr_book_lesson(e2, i2, v2, t0, gen_random_uuid());

  -- The course is fully booked: moving is still possible.
  begin perform public.dr_move_lesson(l1, t0, i2, v1); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('to a busy instructor=%s (expect instructor_busy); ', v);
  begin perform public.dr_move_lesson(l1, t0, i1, v2); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('to a busy car=%s (expect vehicle_busy); ', v);
  select format('%s/%s/%s', instructor_id = i1, vehicle_id = v1, starts_at = t0) into v from public.dr_lessons where id = l1; res := res || format('nothing changed=%s (expect t/t/t); ', v);
  select format('%s/%s', count(*) filter (where resource_id = i1 and starts_at = t0), count(*) filter (where resource_id = v1 and starts_at = t0)) into v from public.bookings where tenant_id = ta; res := res || format('bookings as before=%s (expect 1/1); ', v);
  perform public.dr_move_lesson(l1, t0 + interval '2 hours', i2, v2);
  select format('%s/%s/%s/%s', instructor_id = i2, vehicle_id = v2, starts_at = t0 + interval '2 hours', ends_at - starts_at) into v from public.dr_lessons where id = l1; res := res || format('moved=%s (expect t/t/t/01:30:00); ', v);
  select count(*) into n from public.bookings where tenant_id = ta and status <> 'cancelled'; res := res || format('bookings=%s (expect 6); ', n);
  l3 := public.dr_book_lesson(e2, i1, v1, t0 + interval '3 hours', gen_random_uuid());
  res := res || format('the old hours are free=%s (expect t); ', l3 is not null);
  begin perform public.dr_move_lesson(l1, t0 + interval '1 day', i2, v2); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('onto the own other lesson=%s (expect student_busy); ', v);
  perform public.dr_move_lesson(l1, t0 + interval '2 hours', i2, null);
  select format('%s/%s', vehicle_id is null, vehicle_booking_id is null) into v from public.dr_lessons where id = l1; res := res || format('without a car=%s (expect t/t); ', v);
  perform public.dr_move_lesson(l1, t0 + interval '2 hours', i2, v2);
  perform public.dr_move_lesson(l1, t0 + interval '2 hours', i2, v2);
  select count(*) || '/' || max(moved_by_name) into v from public.dr_lesson_moves where lesson_id = l1; res := res || format('kept=%s (expect 3/Clerk); ', v);
  begin perform public.dr_move_lesson(l1, t0, i3, null); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('to who left=%s (expect instructor_not_found); ', v);
  begin perform public.dr_move_lesson(l1, now() - interval '1 hour', i2, null); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('into the past=%s (expect lesson_past); ', v);
  begin perform public.dr_move_lesson(l1, null, i2, null); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('no time=%s (expect bad_date); ', v);

  perform set_config('role', 'postgres', true);
  insert into public.notifications(tenant_id, channel, to_addr, body) values (ta, 'sms', '0911810002', 'x') returning id into nid;
  insert into public.dr_reminders(tenant_id, enrollment_id, kind, ref_id, for_day, notification_id) values (ta, e1, 'lessons', e1, today + 2, nid);
  perform set_config('role', 'authenticated', true);
  perform public.dr_move_lesson(l1, t0 + interval '4 hours', i2, v2);
  perform set_config('role', 'postgres', true);
  select (select status from public.notifications where id = nid) || '/' || (select count(*) from public.dr_reminders where notification_id = nid) into v; res := res || format('waiting reminder=%s (expect skipped/0); ', v);
  perform set_config('role', 'authenticated', true);

  perform public.dr_mark_lesson(l2, 'cancelled');
  begin perform public.dr_move_lesson(l2, t0 + interval '3 days', i1, null); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('a cancelled one=%s (expect lesson_marked); ', v);
  begin insert into public.dr_lesson_moves(lesson_id, old_starts_at, new_starts_at, old_instructor_id, new_instructor_id) values (l1, now(), now(), i1, i1); v := 'saved'; exception when others then v := sqlstate; end; res := res || format('past the function=%s (expect 42501); ', v);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  begin perform public.dr_move_lesson(l1, t0, i1, null); v := 'moved'; exception when others then v := sqlerrm; end; res := res || format('another school=%s (expect lesson_not_found); ', v);
  select count(*) into n from public.dr_lesson_moves; res := res || format('another school reads=%s (expect 0); ', n);
  perform set_config('role', 'anon', true); perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin perform public.dr_move_lesson(l1, t0, i1, null); v := 'moved'; exception when others then v := sqlstate; end; res := res || format('the public=%s (expect 42501)', v);
  perform set_config('role', 'postgres', true);
  raise exception 'RESULTS: %', res;
end $test$;
