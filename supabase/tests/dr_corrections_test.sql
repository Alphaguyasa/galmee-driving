-- Test for 20261222231000_dr_corrections.sql (run after it). Always rolls back; prints RESULTS: ...
do $test$
declare
  ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid();
  uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  today date := (now() at time zone 'Africa/Addis_Ababa')::date;
  c uuid; e uuid; e2 uuid; ins uuid; car uuid; p1 uuid; p2 uuid; pd uuid; x uuid; k uuid; k2 uuid; r uuid := gen_random_uuid(); l1 uuid; l2 uuid;
  n int; v text; res text := '';
  function_owner text := current_user;
begin
  insert into public.tenants(id, name, vertical) values (ta, 'School A', 'driving'), (tb, 'School B', 'driving');
  if to_regclass('auth.users') is not null then
    insert into auth.users(id, aud, role, email) values (uo, 'authenticated', 'authenticated', 'drc-o@test.invalid'),
      (us, 'authenticated', 'authenticated', 'drc-s@test.invalid'), (ub, 'authenticated', 'authenticated', 'drc-b@test.invalid');
  end if;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Clerk', 'staff'), (ub, tb, 'B owner', 'owner');
  insert into public.dr_courses(tenant_id, name, lessons_total, lesson_minutes, fee) values (ta, 'Automobile', 3, 60, 10000) returning id into c;
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Girma') returning id into ins;
  insert into public.dr_vehicles(tenant_id, plate) values (ta, 'AA 1') returning id into car;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  e := public.dr_enroll('Liya Mesfin', '0911810002', c, today, null, null, 1000, 'cash', 3, today + 30, gen_random_uuid());  -- 9000 in 3 x 3000
  p1 := public.dr_pay(e, 4000, 'cash', null, gen_random_uuid());
  p2 := public.dr_pay(e, 500, 'telebirr', null, gen_random_uuid());
  begin perform public.dr_cancel_payment(p1, 'wrong student'); v := 'done'; exception when others then v := sqlerrm; end;
  res := res || format('clerk cancels payment=%s (expect not_allowed); ', v);

  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  begin perform public.dr_cancel_payment(p1, ' x '); v := 'done'; exception when others then v := sqlerrm; end;
  res := res || format('no reason=%s (expect reason_required); ', v);
  k := public.dr_cancel_payment(p1, 'wrong student'); k2 := public.dr_cancel_payment(p1, 'again');
  select string_agg(seq || ':' || paid, ',' order by seq) into v from public.dr_installments where enrollment_id = e;
  res := res || format('twice same=%s paid=%s installments=%s (expect t 1500.00 1:500.00,2:0.00,3:0.00); ', k = k2, (select paid_total from public.dr_enrollments where id = e), v);
  select id into pd from public.dr_payments where enrollment_id = e and reference = 'registration';
  perform public.dr_cancel_payment(pd, 'never received');
  select string_agg(seq || ':' || amount || '-' || paid, ',' order by seq) into v from public.dr_installments where enrollment_id = e;
  res := res || format('down payment cancelled: balance=%s installments=%s (expect 9500.00 1:3000.00-500.00,2:3000.00-0.00,3:3000.00-0.00,4:1000.00-0.00); ', (select balance from public.dr_enrollments where id = e), v);
  select sum(case type when 'debt' then amount else -amount end)::text into v from public.credit_ledger where customer_id = (select customer_id from public.dr_enrollments where id = e);
  res := res || format('ledger=%s (expect 9500.00); ', v);
  select tx_count || ' ' || sales_total || ' ' || cash_total || ' ' || owed_total || ' ' || (extra->>'cancelled_count') || ' ' || (extra->>'cancelled_total') into v from public.dr_owner_summary where tenant_id = ta;
  res := res || format('summary=%s (expect 3 500.00 0.00 9500.00 2 5000.00); ', v);
  begin insert into public.dr_payment_cancellations(payment_id, enrollment_id, amount, method, reason) values (p2, e, 1, 'cash', 'sneak'); v := 'saved'; exception when others then v := 'denied'; end;
  res := res || format('direct insert=%s (expect denied); ', v);

  -- exams
  x := public.dr_add_exam(e, 'theory', today + 5, 'Office', gen_random_uuid());
  reset role;
  insert into public.notifications(id, tenant_id, channel, to_addr, body) values (k, ta, 'sms', '0911810002', 'exam on day 5 and a lesson'), (k2, ta, 'sms', '0911810002', 'x') on conflict do nothing;
  insert into public.dr_reminders(tenant_id, enrollment_id, kind, ref_id, for_day, notification_id) values (ta, e, 'exam', x, today + 5, k), (ta, e, 'lessons', e, today + 1, k);
  insert into public.dr_exam_nudges(exam_id, tenant_id, notification_id) values (x, ta, null);
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  perform public.dr_move_exam(x, today + 9, ' Adama ');
  reset role;
  res := res || format('moved=%s sms=%s reminders=%s nudges=%s (expect 9 Adama skipped 0 0); ', (select exam_on - today || ' ' || place from public.dr_exams where id = x),
    (select status from public.notifications where id = k), (select count(*) from public.dr_reminders where enrollment_id = e), (select count(*) from public.dr_exam_nudges where exam_id = x));
  perform set_config('role', 'authenticated', true);
  perform public.dr_cancel_exam(x); perform public.dr_cancel_exam(x);
  begin perform public.dr_move_exam(x, today + 1, null); v := 'moved'; exception when others then v := sqlerrm; end;
  res := res || format('cancelled=%s then move=%s (expect cancelled exam_done); ', (select result from public.dr_exams where id = x), v);
  x := public.dr_add_exam(e, 'theory', today + 20, null, gen_random_uuid());
  res := res || format('new date after cancelling=%s (expect t); ', x is not null);

  -- extra lessons
  l1 := public.dr_book_lesson(e, ins, car, date_trunc('hour', now()) + interval '2 days', gen_random_uuid());
  l2 := public.dr_book_lesson(e, ins, car, date_trunc('hour', now()) + interval '3 days', gen_random_uuid());
  perform public.dr_book_lesson(e, ins, car, date_trunc('hour', now()) + interval '4 days', gen_random_uuid());
  begin perform public.dr_add_lessons(e, 2, 800, null, r); v := 'added'; exception when others then v := sqlerrm; end;
  res := res || format('clerk adds lessons=%s (expect not_allowed); ', v);
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  perform public.dr_add_lessons(e, 2, 800, today + 3, r); perform public.dr_add_lessons(e, 2, 800, today + 3, r);
  select lessons_total || ' ' || fee || ' ' || balance into v from public.dr_enrollments where id = e;
  res := res || format('extra lessons once=%s last installment=%s (expect 5 10800.00 10300.00, 5 800.00); ', v, (select seq || ' ' || amount from public.dr_installments where enrollment_id = e order by seq desc limit 1));
  begin perform public.dr_add_lessons(e, 0, 1, null, gen_random_uuid()); v := 'added'; exception when others then v := sqlerrm; end;
  res := res || format('no lessons=%s (expect bad_lessons); ', v);
  v := public.dr_book_lesson(e, ins, null, date_trunc('hour', now()) + interval '5 days', gen_random_uuid())::text;
  res := res || format('books the extra one=%s (expect t); ', v is not null);

  -- stop and come back
  perform public.dr_stop_student(e, 'moved to Dubai', true); perform public.dr_stop_student(e, 'moved to Dubai', true);
  select status || ' ' || fee || ' ' || balance || ' ' || stop_reason into v from public.dr_enrollments where id = e;
  select count(*) into n from public.dr_lessons where enrollment_id = e and status = 'scheduled';
  res := res || format('stopped=%s lessons left=%s exam=%s (expect withdrawn 500.00 0.00 moved to Dubai 0 cancelled); ', v, n, (select result from public.dr_exams where id = x));
  select sum(amount - paid)::text || ' ' || count(*) into v from public.dr_installments where enrollment_id = e;
  res := res || format('open installments=%s (expect 0.00 1); ', v);
  select sum(case type when 'debt' then amount else -amount end)::text into v from public.credit_ledger where customer_id = (select customer_id from public.dr_enrollments where id = e);
  res := res || format('ledger after closing=%s (expect 0.00); ', v);
  e2 := public.dr_enroll('Other', '0911810009', c, today, null, null, 0, 'cash', 1, today + 30, gen_random_uuid());
  v := public.dr_book_lesson(e2, ins, car, date_trunc('hour', now()) + interval '2 days', gen_random_uuid())::text;
  res := res || format('freed time can be booked=%s (expect t); ', v is not null);
  perform public.dr_resume_student(e);
  res := res || format('back=%s (expect active t); ', (select status || ' ' || (stopped_at is null) from public.dr_enrollments where id = e));
  perform public.dr_stop_student(e, 'again', false);
  e2 := public.dr_enroll('Liya Mesfin', '0911810002', c, today, null, null, 0, 'cash', 1, today + 30, gen_random_uuid());
  begin perform public.dr_resume_student(e); v := 'back'; exception when others then v := sqlerrm; end;
  res := res || format('back while on the same course again=%s (expect already_enrolled); ', v);
  perform public.dr_stop_student(e2, 'keeps owing', false);
  res := res || format('stopped with debt=%s owed=%s (expect 10000.00, only the other student: 10000.00); ', (select balance from public.dr_enrollments where id = e2), (select owed_total from public.dr_owner_summary where tenant_id = ta));

  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  v := '';
  begin perform public.dr_cancel_payment(p2, 'steal it'); exception when others then v := v || sqlerrm || ' '; end;
  begin perform public.dr_move_exam(x, today, null); exception when others then v := v || sqlerrm || ' '; end;
  begin perform public.dr_cancel_exam(x); exception when others then v := v || sqlerrm || ' '; end;
  begin perform public.dr_stop_student(e, 'steal it', true); exception when others then v := v || sqlerrm || ' '; end;
  begin perform public.dr_resume_student(e); exception when others then v := v || sqlerrm || ' '; end;
  begin perform public.dr_add_lessons(e, 1, 1, null, gen_random_uuid()); exception when others then v := v || sqlerrm; end;
  res := res || format('B=%s sees %s (expect payment_not_found exam_not_found exam_not_found enrollment_not_found x3, 0); ', v, (select count(*) from public.dr_payment_cancellations) + (select count(*) from public.dr_extra_lessons));
  res := res || format('anon=%s (expect f)', has_function_privilege('anon', 'public.dr_cancel_payment(uuid,text)', 'execute') or has_table_privilege('anon', 'public.dr_payment_cancellations', 'select') or has_function_privilege('authenticated', 'private.dr_forget_exam_reminders(uuid,uuid)', 'execute'));
  raise exception 'RESULTS: %', res;
end $test$;
