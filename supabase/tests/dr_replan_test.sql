-- Test for 20261224213000_dr_replan.sql (run after it). Always rolls back; prints RESULTS: ...
do $test$
declare
  ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid(); uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  today date := (now() at time zone 'Africa/Addis_Ababa')::date;
  c uuid; e uuid; r1 uuid := gen_random_uuid(); a uuid; b uuid; nid uuid; v text; res text := '';
begin
  insert into public.tenants(id, name, vertical) values (ta, 'School A', 'driving'), (tb, 'School B', 'driving');
  insert into auth.users(id, aud, role, email) values (uo, 'authenticated', 'authenticated', 'rp-o@test.invalid'), (us, 'authenticated', 'authenticated', 'rp-s@test.invalid'), (ub, 'authenticated', 'authenticated', 'rp-b@test.invalid');
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Clerk', 'staff'), (ub, tb, 'B owner', 'owner');
  insert into public.dr_courses(tenant_id, name, lessons_total, lesson_minutes, fee) values (ta, 'Automobile', 20, 60, 9000) returning id into c;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  e := public.dr_enroll('Liya', '0911810002', c, today - 40, null, null, 3000, 'cash', 3, today - 5, gen_random_uuid());
  perform public.dr_pay(e, 2500, 'cash', null, gen_random_uuid());
  -- Now 3500 is owed: 1500 of the second part and the third of 2000.
  begin perform public.dr_replan(e, format('[{"due_on":"%s","amount":3000}]', today + 10)::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('parts that are too little=%s (expect plan_mismatch); ', v);
  begin perform public.dr_replan(e, format('[{"due_on":"%s","amount":3500}]', today - 1)::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('a day that is over=%s (expect bad_installments); ', v);
  begin perform public.dr_replan(e, format('[{"due_on":"%s","amount":4000},{"due_on":"%s","amount":-500}]', today + 1, today + 2)::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('a negative part=%s (expect bad_installments); ', v);
  begin perform public.dr_replan(e, format('[{"due_on":"%s","amount":3000}]', today + 10)::jsonb, 500, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('a discount without a reason=%s (expect reason_required); ', v);

  perform set_config('role', 'postgres', true);
  insert into public.notifications(tenant_id, channel, to_addr, body) values (ta, 'sms', '0911810002', 'x') returning id into nid;
  insert into public.dr_reminders(tenant_id, enrollment_id, kind, ref_id, for_day, notification_id) select ta, e, 'installment', id, due_on, nid from public.dr_installments where enrollment_id = e and seq = 3;
  perform set_config('role', 'authenticated', true);

  a := public.dr_replan(e, format('[{"due_on":"%s","amount":2000},{"due_on":"%s","amount":1000}]', today + 40, today + 10)::jsonb, 500, 'brother and sister', r1);
  b := public.dr_replan(e, format('[{"due_on":"%s","amount":2000},{"due_on":"%s","amount":1000}]', today + 40, today + 10)::jsonb, 500, 'brother and sister', r1);
  select format('%s/%s/%s', fee, paid_total, balance) into v from public.dr_enrollments where id = e; res := res || format('fee, paid, owed=%s (expect 8500.00/5500.00/3000.00); ', v);
  res := res || format('sent twice is one=%s (expect t); ', a = b);
  select string_agg(format('%s:%s-%s@%s', seq, amount, paid, due_on - today), ' ' order by seq) into v from public.dr_installments where enrollment_id = e;
  res := res || format('plan=%s (expect 1:2000.00-2000.00@-5 2:500.00-500.00@%s 3:1000.00-0.00@10 4:2000.00-0.00@40); ', v, ((today - 5) + interval '1 month')::date - today);
  select overdue::text into v from public.dr_student_board where id = e; res := res || format('late=%s (expect 0); ', v);
  perform set_config('role', 'postgres', true);
  select (select status from public.notifications where id = nid) || '/' || (select count(*) from public.dr_reminders where enrollment_id = e) into v; res := res || format('waiting reminder=%s (expect skipped/0); ', v);
  perform set_config('role', 'authenticated', true);
  select format('%s/%s/%s/%s', jsonb_array_length(old_parts), old_parts->0->>'amount', discount, created_by_name) into v from public.dr_replans where id = a; res := res || format('kept=%s (expect 2/1500.00/500.00/Owner); ', v);
  select sum(case when type = 'debt' then amount else -amount end)::text into v from public.credit_ledger where tenant_id = ta; res := res || format('the book agrees=%s (expect 3000.00); ', v);
  perform public.dr_pay(e, 1500, 'cash', null, gen_random_uuid());
  select string_agg(format('%s:%s', seq, paid), ' ' order by seq) into v from public.dr_installments where enrollment_id = e; res := res || format('the next payment=%s (expect 1:2000.00 2:500.00 3:1000.00 4:500.00); ', v);
  begin perform public.dr_replan(e, format('[{"due_on":"%s","amount":3000}]', today + 10)::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('owed changed meanwhile=%s (expect plan_mismatch); ', v);
  -- Letting the whole rest go needs no parts.
  perform public.dr_replan(e, '[]'::jsonb, 1500, 'hardship', gen_random_uuid());
  select format('%s/%s/%s', fee, balance, (select count(*) from public.dr_installments i where i.enrollment_id = e and i.paid < i.amount)) into v from public.dr_enrollments where id = e; res := res || format('all let go=%s (expect 7000.00/0.00/0); ', v);
  begin perform public.dr_replan(e, '[]'::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('nothing owed=%s (expect plan_mismatch); ', v);

  begin insert into public.dr_replans(enrollment_id, old_parts, new_parts, client_ref) values (e, '[]', '[]', gen_random_uuid()); v := 'saved'; exception when others then v := sqlstate; end; res := res || format('past the function=%s (expect 42501); ', v);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  begin perform public.dr_replan(e, '[]'::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('a clerk=%s (expect not_allowed); ', v);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  begin perform public.dr_replan(e, '[]'::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlerrm; end; res := res || format('another school=%s (expect enrollment_not_found); ', v);
  select count(*)::text into v from public.dr_replans; res := res || format('another school reads=%s (expect 0); ', v);
  perform set_config('role', 'anon', true); perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin perform public.dr_replan(e, '[]'::jsonb, 0, null, gen_random_uuid()); v := 'saved'; exception when others then v := sqlstate; end; res := res || format('the public=%s (expect 42501)', v);
  perform set_config('role', 'postgres', true);
  raise exception 'RESULTS: %', res;
end $test$;
