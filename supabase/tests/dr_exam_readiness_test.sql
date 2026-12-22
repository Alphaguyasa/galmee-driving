-- dr_exam_readiness test. Run AFTER the migration (or inside one rolled-back block with it); it RAISES so everything rolls back.
do $t$
declare ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid();
  ta uuid; tb uuid; ca uuid; cb uuid; ea uuid; eb uuid; xa uuid; xb uuid; q_id uuid; q_med uuid; q_eye uuid; q_age uuid; q_new uuid;
  r text := ''; n int; msg text; st text; nt text; rs text;
begin
  insert into auth.users(id, aud, role, email) values
    (ua,'authenticated','authenticated','dr-er-a@test.invalid'),(ub,'authenticated','authenticated','dr-er-b@test.invalid'),(uc,'authenticated','authenticated','dr-er-c@test.invalid');
  insert into public.tenants(name, vertical) values ('ER A','driving') returning id into ta;
  insert into public.tenants(name, vertical) values ('ER B','driving') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'A owner','owner'), (ub, tb, 'B owner','owner'), (uc, ta, 'A desk','staff');

  r := r || 'eth date=' || private.dr_eth_date_am(date '2026-09-11') || ' / ' || private.dr_eth_date_am(date '2026-12-13')
         || ' (expect መስከረም 1, 2019 / ታኅሣሥ 4, 2019); ';

  perform set_config('role','authenticated', true);
  -- School B: one student with an exam.
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  insert into public.dr_courses(name, lessons_total, fee, lesson_minutes) values ('B course', 3, 900, 60) returning id into cb;
  eb := public.dr_enroll('Student B','0911000002',cb,current_date,null,null,900,'cash');
  xb := public.dr_add_exam(eb, 'theory', current_date + 5, null, null);

  -- School A: paid in full, ID card received, no birth date.
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  insert into public.dr_courses(name, lessons_total, fee, lesson_minutes) values ('A course', 3, 900, 60) returning id into ca;
  ea := public.dr_enroll('Student A','0911 000 001',ca,current_date,null,array['id_card'],900,'cash');
  xa := public.dr_add_exam(ea, 'theory', current_date + 5, null, null);

  select count(*) into n from public.dr_exam_readiness(array[xa]);
  r := r || 'rows=' || n || ' (expect 6); ';
  perform set_config('role','postgres', true);
  perform private.dr_seed_exam_requirements(ta);
  perform set_config('role','authenticated', true);
  begin perform private.dr_seed_exam_requirements(ta); msg := 'ran'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'seed as user=' || msg || ' (expect permission denied); ';
  select count(*) into n from public.dr_exam_requirements;
  r := r || 'seed twice=' || n || ' (expect 6); ';
  select id into q_id from public.dr_exam_requirements where seed_key = 'id_card';
  select id into q_med from public.dr_exam_requirements where seed_key = 'medical';
  select id into q_eye from public.dr_exam_requirements where seed_key = 'eye_test';
  select id into q_age from public.dr_exam_requirements where seed_key = 'age_18';

  select string_agg(q.seed_key || ':' || rd.state, ',' order by q.sort) into msg
    from public.dr_exam_readiness(array[xa]) rd join public.dr_exam_requirements q on q.id = rd.requirement_id;
  r := r || 'states=' || msg || ' (expect id_card:ok,medical:missing,photo:missing,eye_test:missing,paid:ok,age_18:missing); ';
  select reason into rs from public.dr_exam_readiness(array[xa]) where requirement_id = q_age;
  r := r || 'age reason=' || coalesce(rs, 'null') || ' (expect no_birth_date); ';

  -- Direct writes are refused.
  begin insert into public.dr_exam_requirements(name, kind) values ('Sneaky', 'manual'); msg := 'ran'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'direct requirement insert=' || msg || ' (expect permission denied); ';
  begin insert into public.dr_exam_checks(exam_id, requirement_id, state) values (xa, q_med, 'ok'); msg := 'ran'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'direct check insert=' || msg || ' (expect permission denied); ';

  -- Birth date drives the age rule.
  perform public.dr_set_birth_date(ea, date '2000-01-01');
  select state into st from public.dr_exam_readiness(array[xa]) where requirement_id = q_age;
  r := r || 'age adult=' || st || ' (expect ok); ';
  perform public.dr_set_birth_date(ea, (current_date - interval '17 years')::date);
  select state into st from public.dr_exam_readiness(array[xa]) where requirement_id = q_age;
  r := r || 'age 17=' || st || ' (expect missing); ';
  begin perform public.dr_set_birth_date(ea, current_date + 1); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'future birth=' || msg || ' (expect bad_date); ';

  -- The desk (staff) ticks and waives.
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role','authenticated')::text, true);
  begin perform public.dr_set_check(xa, q_med, 'ok', null); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'hand ok on paper=' || msg || ' (expect auto_requirement); ';
  begin perform public.dr_set_check(xa, q_med, 'waived', ' '); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'waive without note=' || msg || ' (expect note_required); ';
  perform public.dr_set_check(xa, q_med, 'waived', 'Brings it on the day');
  select state, note into st, nt from public.dr_exam_readiness(array[xa]) where requirement_id = q_med;
  r := r || 'waived=' || st || '/' || coalesce(nt, 'null') || ' (expect waived/Brings it on the day); ';
  perform public.dr_set_check(xa, q_eye, 'ok', null);
  select state into st from public.dr_exam_readiness(array[xa]) where requirement_id = q_eye;
  r := r || 'eye ticked=' || st || ' (expect ok); ';
  perform public.dr_set_check(xa, q_eye, 'missing', null);
  select state into st from public.dr_exam_readiness(array[xa]) where requirement_id = q_eye;
  r := r || 'eye cleared=' || st || ' (expect missing); ';
  begin perform public.dr_toggle_requirement(q_med, false); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'staff toggle=' || msg || ' (expect not_allowed); ';
  begin perform public.dr_save_requirement(null, 'Old licence', null, null, 'manual'); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'staff save=' || msg || ' (expect not_allowed); ';
  begin perform public.dr_queue_exam_nudges(array[xa]); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'staff nudge=' || msg || ' (expect not_allowed); ';

  -- Owner: requirements, deactivation, nudges.
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  q_new := public.dr_save_requirement(null, 'Old licence copy', 'የቀድሞ መንጃ ፈቃድ ኮፒ', null, 'manual', null, null, 70);
  begin perform public.dr_save_requirement(null, 'Bad', null, null, 'document'); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'document without kind=' || msg || ' (expect bad_requirement); ';
  perform public.dr_toggle_requirement(q_med, false);
  select count(*) into n from public.dr_exam_readiness(array[xa]);
  r := r || 'rows after add+off=' || n || ' (expect 6); ';
  select count(*) into n from public.dr_exam_checks where requirement_id = q_med;
  r := r || 'old waiver kept=' || n || ' (expect 1); ';
  n := public.dr_queue_exam_nudges(array[xa]);
  r := r || 'nudge=' || n || ' (expect 1); ';
  n := public.dr_queue_exam_nudges(array[xa]);
  r := r || 'nudge again=' || n || ' (expect 0); ';
  perform set_config('role','postgres', true);
  select count(*) into n from public.notifications where tenant_id = ta and to_addr = '0911000001' and channel = 'sms' and persona = 'student'
    and body like 'ER A፦ ለ% ፈተና%' and body like '%ፓስፖርት ፎቶ (2)%' and body like '%የቀድሞ መንጃ ፈቃድ ኮፒ%';
  r := r || 'sms queued with items=' || n || ' (expect 1); ';
  select count(*) into n from public.notifications where tenant_id = ta and body like '%የሕክምና ማስረጃ%';
  r := r || 'turned-off item not in sms=' || n || ' (expect 0); ';
  select count(*) into n from public.notifications where tenant_id = ta and body like '%መታወቂያ%';
  r := r || 'received paper not in sms=' || n || ' (expect 0); ';
  perform set_config('role','authenticated', true);

  -- After a result, the checklist is closed.
  perform public.dr_exam_result(xa, 'passed');
  begin perform public.dr_set_check(xa, q_eye, 'ok', null); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'tick after result=' || msg || ' (expect exam_done); ';

  -- School B cannot see or touch school A.
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select count(*) into n from public.dr_exam_readiness(array[xa]);
  r := r || 'B readiness of A=' || n || ' (expect 0); ';
  select count(*) into n from public.dr_exam_readiness(array[xb]);
  r := r || 'B own rows=' || n || ' (expect 6); ';
  begin perform public.dr_set_check(xa, q_eye, 'ok', null); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'B check on A=' || msg || ' (expect exam_not_found); ';
  begin perform public.dr_set_check(xb, q_eye, 'ok', null); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'B uses A requirement=' || msg || ' (expect requirement_not_found); ';
  begin perform public.dr_toggle_requirement(q_id, false); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'B toggles A requirement=' || msg || ' (expect requirement_not_found); ';
  select count(*) into n from public.dr_exam_checks;
  r := r || 'B sees checks=' || n || ' (expect 0); ';
  select count(*) into n from public.dr_exam_nudges;
  r := r || 'B sees nudges=' || n || ' (expect 0); ';
  begin perform public.dr_set_birth_date(ea, date '2000-01-01'); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'B sets A birth date=' || msg || ' (expect enrollment_not_found); ';

  -- Anonymous visitors get nothing.
  perform set_config('role','anon', true);
  perform set_config('request.jwt.claims', json_build_object('role','anon')::text, true);
  begin select count(*) into n from public.dr_exam_requirements; msg := n::text; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'anon requirements=' || msg || ' (expect permission denied); ';
  begin perform public.dr_exam_readiness(array[xa]); msg := 'ran'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'anon readiness=' || msg || ' (expect permission denied); ';

  raise exception 'RESULTS: %', r;
end $t$;
