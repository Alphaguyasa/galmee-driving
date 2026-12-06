-- dr_owner_summary test. Run with Supabase `execute_sql` after the migration (or wrapped with it in one block);
-- it RAISES so everything rolls back. Uses the existing demo owners (no auth.users writes), adds a test course,
-- and compares before/after.
do $$
declare
  td uuid := '600e874b-ec58-4eb3-842d-551d3359fff9';  -- Galmee Driving School Demo
  us uuid := '93e776ba-0f28-42d0-8797-772eb6a812de';  -- its owner
  up uuid := 'b2a3e6ed-0def-44d1-89da-37d08f451de2';  -- Galmee Pharmacy Demo owner
  c uuid; e uuid; b record; x record; r text := '';
  today date := (now() at time zone 'Africa/Addis_Ababa')::date;
begin
  insert into public.dr_courses(tenant_id, name, licence_class, lessons_total, fee) values (td, 'Test course', 'Auto', 10, 5000) returning id into c;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  select * into b from public.dr_owner_summary;
  r := r || 'rows=' || (select count(*) from public.dr_owner_summary) || ' (expect 1); ';
  r := r || 'day=' || (b.day = today) || ' (expect true); ';

  e := public.dr_enroll('Summary Student', '0911000941', c, today, null, null, 1000, 'cash', 2, today + 30, null);
  perform public.dr_pay(e, 500, 'telebirr', 'TX-T', null);
  perform public.dr_add_exam(e, 'theory', today + 3, 'Test place', null);

  select * into x from public.dr_owner_summary;
  r := r || 'tx+' || (x.tx_count - b.tx_count) || ' sales+' || (x.sales_total - b.sales_total) || ' cash+' || (x.cash_total - b.cash_total)
       || ' credit=' || x.credit_total || ' (expect tx+2 sales+1500.00 cash+1000.00 credit=0.00); ';
  r := r || 'owed+' || (x.owed_total - b.owed_total) || ' attention+' || (x.attention_count - b.attention_count)
       || ' (expect owed+3500.00 attention+1); ';
  r := r || 'telebirr+' || ((x.extra->>'telebirr_total')::numeric - (b.extra->>'telebirr_total')::numeric)
       || ' new+' || ((x.extra->>'new_students_today')::int - (b.extra->>'new_students_today')::int)
       || ' active+' || ((x.extra->>'active_students')::int - (b.extra->>'active_students')::int)
       || ' (expect telebirr+500.00 new+1 active+1); ';
  r := r || 'no names=' || (x.extra::text not like '%Summary%' and x.extra::text not like '%0911000941%') || ' (expect true); ';

  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := r || 'pharmacy owner sees driving=' || (select count(*) from public.dr_owner_summary) || ' (expect 0); ';

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform 1 from public.dr_owner_summary;
    r := r || 'anon=allowed (expect permission denied); ';
  exception when insufficient_privilege then r := r || 'anon=permission denied (expect permission denied); ';
  end;
  perform set_config('role', 'postgres', true);
  r := r || 'authenticated may write=' || (has_table_privilege('authenticated', 'public.dr_owner_summary', 'UPDATE')
       or has_table_privilege('authenticated', 'public.dr_owner_summary', 'INSERT')) || ' (expect false); ';
  raise exception 'DR_SUMMARY_TEST_RESULTS: %', r;
end $$;
