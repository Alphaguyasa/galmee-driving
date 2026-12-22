-- Test for 20261222160000_dr_reminders.sql (run after it). Always rolls back; prints RESULTS: ...
do $test$
declare
  ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid();
  uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  d date := (now() at time zone 'Africa/Addis_Ababa')::date;
  c1 uuid; c2 uuid; c3 uuid; k uuid; i uuid; e1 uuid; e2 uuid; e3 uuid; x uuid; n int; v text; res text := '';
begin
  insert into public.tenants(id, name, vertical) values (ta, 'School A', 'driving'), (tb, 'School B', 'driving');
  if to_regclass('auth.users') is not null then
    insert into auth.users(id, aud, role, email) values (uo, 'authenticated', 'authenticated', 'drr-o@test.invalid'),
      (us, 'authenticated', 'authenticated', 'drr-s@test.invalid'), (ub, 'authenticated', 'authenticated', 'drr-b@test.invalid');
  end if;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Desk', 'staff'), (ub, tb, 'B owner', 'owner');
  insert into public.customers(tenant_id, name, phone) values (ta, 'Lensa', '0911 00 00 01') returning id into c1;
  insert into public.customers(tenant_id, name, phone) values (ta, 'No phone', null) returning id into c2;
  insert into public.customers(tenant_id, name, phone) values (ta, 'Left', '0911000003') returning id into c3;
  insert into public.dr_courses(tenant_id, name, lessons_total, lesson_minutes, fee) values (ta, 'Auto', 20, 60, 9000) returning id into k;
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Fikru') returning id into i;
  insert into public.dr_enrollments(tenant_id, customer_id, course_id, start_on, fee, lessons_total, lesson_minutes) values (ta, c1, k, d - 30, 9000, 20, 60) returning id into e1;
  insert into public.dr_enrollments(tenant_id, customer_id, course_id, start_on, fee, lessons_total, lesson_minutes) values (ta, c2, k, d - 30, 9000, 20, 60) returning id into e2;
  insert into public.dr_enrollments(tenant_id, customer_id, course_id, start_on, fee, lessons_total, lesson_minutes, status) values (ta, c3, k, d - 30, 9000, 20, 60, 'withdrawn') returning id into e3;
  insert into public.dr_lessons(tenant_id, enrollment_id, instructor_id, starts_at, ends_at, status)
    select ta, e, i, ((d + o)::text || ' ' || t || '+03')::timestamptz, ((d + o)::text || ' ' || t || '+03')::timestamptz + interval '1 hour', st
      from (values (e1, 1, '14:30', 'scheduled'), (e1, 1, '08:00', 'scheduled'), (e1, 1, '10:00', 'cancelled'), (e1, 2, '08:00', 'scheduled'),
                   (e2, 1, '09:00', 'scheduled'), (e3, 1, '11:00', 'scheduled')) z(e, o, t, st);
  insert into public.dr_installments(tenant_id, enrollment_id, seq, due_on, amount, paid) values (ta, e1, 1, d + 2, 3000, 500), (ta, e1, 2, d + 32, 3000, 0), (ta, e1, 3, d + 1, 3000, 3000);
  insert into public.dr_exams(tenant_id, enrollment_id, kind, exam_on, place) values (ta, e1, 'practical', d + 3, 'Shashamane') returning id into x;

  res := res || format('clock=%s | %s | %s (expect ጠዋት 2:00 (08:00) | ከሰዓት 6:15 (12:15) | ማታ 12:00 (18:00)); ',
    private.dr_eth_hour_am('2026-12-23 05:00+00'), private.dr_eth_hour_am('2026-12-23 09:15+00'), private.dr_eth_hour_am('2026-12-23 15:00+00'));

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  res := res || format('nothing switched on=%s (expect 0); ', public.dr_queue_reminders());
  insert into public.dr_reminder_settings(lessons) values (true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  begin update public.dr_reminder_settings set exams = true; get diagnostics n = row_count; v := n::text; exception when others then v := 'denied'; end;
  res := res || format('staff switch=%s (expect 0); ', v);
  begin perform public.dr_queue_reminders(); v := 'ran'; exception when others then v := sqlerrm; end;
  res := res || format('staff button=%s (expect not_allowed); ', v);
  begin insert into public.dr_reminders(enrollment_id, kind, ref_id, for_day) values (e1, 'exam', x, d); v := 'written'; exception when others then v := 'denied'; end;
  res := res || format('direct write=%s (expect denied); ', v);
  begin perform private.dr_queue_reminders_for(ta, d); v := 'ran'; exception when others then v := 'denied'; end;
  res := res || format('internal call=%s (expect denied); ', v);

  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  res := res || format('lessons only=%s (expect 1: no phone and withdrawn skipped); ', public.dr_queue_reminders());
  res := res || format('again=%s (expect 0); ', public.dr_queue_reminders());
  update public.dr_reminder_settings set installments = true, exams = true;
  res := res || format('installment and exam on=%s (expect 1 message); ', public.dr_queue_reminders());
  select count(*) into n from public.dr_reminders;
  res := res || format('reminder rows=%s (expect 3); ', n);
  perform set_config('role', 'postgres', true);
  select string_agg(body, ' ## ' order by body) into v from public.notifications where tenant_id = ta;
  res := res || format('texts=%s; ', v);
  select string_agg(distinct to_addr, ',') into v from public.notifications where tenant_id = ta;
  res := res || format('to=%s (expect 0911000001); ', v);
  update public.dr_exams set exam_on = d + 2 where id = x;
  -- The evening job must reach a school on trial (every new school is) and skip a suspended one.
  update public.tenants set status = 'suspended' where id = ta;
  select private.dr_queue_reminders_all() into n;
  update public.tenants set status = 'trial' where id = ta;
  res := res || format('evening job, suspended=%s, then trial, moved exam announced again=%s (expect 0 1); ', n, private.dr_queue_reminders_all());
  perform set_config('role', 'authenticated', true);
  res := res || format('button after the job=%s (expect 0); ', public.dr_queue_reminders());

  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  select count(*) into n from public.dr_reminders; v := n::text;
  select count(*) into n from public.dr_reminder_settings; v := v || '/' || n;
  res := res || format('B sees=%s (expect 0/0); ', v);
  begin insert into public.dr_reminder_settings(tenant_id, lessons) values (ta, true); v := 'written'; exception when others then v := 'denied'; end;
  res := res || format('B writes A=%s (expect denied); ', v);
  perform set_config('role', 'anon', true);
  begin perform public.dr_queue_reminders(); v := 'ran'; exception when others then v := 'denied'; end;
  res := res || format('anon=%s (expect denied)', v);
  raise exception 'RESULTS: %', res;
end $test$;
