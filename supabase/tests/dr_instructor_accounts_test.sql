-- Test for 20261220120000_dr_instructor_accounts.sql (run after it). Always rolls back; prints RESULTS: ...
do $test$
declare
  ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid();
  uo uuid := gen_random_uuid(); ui uuid := gen_random_uuid(); ui2 uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); ux uuid := gen_random_uuid();
  i1 uuid; i2 uuid; n int; v text; res text := '';
begin
  insert into public.tenants(id, name, vertical) values (ta, 'School A', 'driving'), (tb, 'School B', 'driving');
  if to_regclass('auth.users') is not null then  -- live: profiles point at real sign-in users
    insert into auth.users(id, aud, role, email) select u, 'authenticated', 'authenticated', 'dri-' || u || '@test.invalid'
      from unnest(array[uo, ui, ui2, ub, ux]) u;
  end if;
  insert into public.profiles(user_id, tenant_id, full_name, role, active) values
    (uo, ta, 'Owner', 'owner', true), (ui, ta, 'Instructor', 'staff', true), (ui2, ta, 'Left', 'staff', false), (ub, tb, 'B staff', 'staff', true);
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Kebede T.') returning id into i1;
  insert into public.dr_instructors(tenant_id, name) values (ta, 'Lemlem A.') returning id into i2;
  perform set_config('role', 'authenticated', true);

  perform set_config('request.jwt.claims', json_build_object('sub', ui, 'role', 'authenticated')::text, true);
  update public.dr_instructors set user_id = ui where id = i1; get diagnostics n = row_count;
  res := res || format('staff links self rows=%s (expect 0); ', n);

  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  update public.dr_instructors set user_id = ui where id = i1; get diagnostics n = row_count;
  res := res || format('owner links rows=%s (expect 1); ', n);
  begin update public.dr_instructors set user_id = ui where id = i2; v := 'linked'; exception when others then v := 'refused'; end;
  res := res || format('same login twice=%s (expect refused); ', v);
  begin update public.dr_instructors set user_id = ub where id = i2; v := 'linked'; exception when others then v := sqlerrm; end;
  res := res || format('other school login=%s (expect user_not_in_business); ', v);
  begin update public.dr_instructors set user_id = ui2 where id = i2; v := 'linked'; exception when others then v := sqlerrm; end;
  res := res || format('inactive login=%s (expect user_not_in_business); ', v);
  begin update public.dr_instructors set user_id = ux where id = i2; v := 'linked'; exception when others then v := 'refused'; end;
  res := res || format('unknown login=%s (expect refused); ', v);
  update public.dr_instructors set user_id = null where id = i1;
  select count(*) into n from public.dr_instructors where user_id is not null;
  res := res || format('unlinked=%s (expect 0); ', n);

  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  select count(*) into n from public.dr_instructors;
  res := res || format('other school sees=%s (expect 0)', n);
  raise exception 'RESULTS: %', res;
end $test$;
