-- dr_document_files test. Run AFTER the migration (or inside one rolled-back block with it); it RAISES so everything rolls back.
do $t$
declare ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); uc uuid := gen_random_uuid();
  ta uuid; tb uuid; ca uuid; ea uuid; eb uuid; p1 text; p2 text; pb text; old text;
  r text := ''; n int; msg text;
begin
  insert into auth.users(id, aud, role, email) values
    (ua,'authenticated','authenticated','dr-df-a@test.invalid'),(ub,'authenticated','authenticated','dr-df-b@test.invalid'),(uc,'authenticated','authenticated','dr-df-c@test.invalid');
  insert into public.tenants(name, vertical) values ('DF A','driving') returning id into ta;
  insert into public.tenants(name, vertical) values ('DF B','driving') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'A owner','owner'), (ub, tb, 'B owner','owner'), (uc, ta, 'A desk','staff');

  -- Supabase's storage.protect_delete statement trigger blocks every SQL delete; turn it off inside this rolled-back
  -- test so the delete POLICIES are what gets checked (the app deletes through the Storage API).
  perform set_config('storage.allow_delete_query', 'true', true);
  perform set_config('role','authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  insert into public.dr_courses(name, lessons_total, fee, lesson_minutes) values ('B course', 3, 900, 60) returning id into ca;
  eb := public.dr_enroll('Student B','0911000002',ca,current_date,null,null,900,'cash');
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  insert into public.dr_courses(name, lessons_total, fee, lesson_minutes) values ('A course', 3, 900, 60) returning id into ca;
  ea := public.dr_enroll('Student A','0911000001',ca,current_date,null,null,900,'cash');
  p1 := ta || '/' || ea || '/' || gen_random_uuid() || '.jpg';
  p2 := ta || '/' || ea || '/' || gen_random_uuid() || '.pdf';

  -- Staff (the desk) uploads and attaches a scan.
  perform set_config('request.jwt.claims', json_build_object('sub', uc, 'role','authenticated')::text, true);
  begin insert into storage.objects(bucket_id, name) values ('dr-documents', p1); msg := 'ok'; exception when others then msg := left(sqlerrm, 40); end;
  r := r || 'staff upload=' || msg || ' (expect ok); ';
  old := public.dr_attach_document(ea, 'id_card', p1);
  r := r || 'first attach old=' || coalesce(old, 'null') || ' (expect null); ';
  select count(*) into n from public.dr_documents where enrollment_id = ea and kind = 'id_card' and file_path = p1;
  r := r || 'row linked=' || n || ' (expect 1); ';
  begin perform public.dr_attach_document(ea, 'photo', p2); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'attach not uploaded=' || msg || ' (expect file_missing); ';
  begin insert into storage.objects(bucket_id, name) values ('dr-documents', ta || '/' || ea || '/notes.txt'); msg := 'ok'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'bad name upload=' || msg || ' (expect new row violates); ';
  begin insert into storage.objects(bucket_id, name) values ('dr-documents', ta || '/' || eb || '/' || gen_random_uuid() || '.jpg'); msg := 'ok'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'upload under other school student=' || msg || ' (expect new row violates); ';
  begin insert into storage.objects(bucket_id, name) values ('dr-documents', tb || '/' || eb || '/' || gen_random_uuid() || '.jpg'); msg := 'ok'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'upload into other school folder=' || msg || ' (expect new row violates); ';
  begin delete from storage.objects where bucket_id = 'dr-documents' and name = p1; get diagnostics n = row_count; msg := n::text; exception when others then msg := left(sqlerrm, 30); end;
  r := r || 'staff delete file=' || msg || ' (expect 0); ';
  begin update public.dr_documents set file_path = null where enrollment_id = ea; get diagnostics n = row_count; msg := n::text; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'direct update=' || msg || ' (expect 0 or permission denied); ';

  -- Owner replaces the scan; the old path comes back for cleanup.
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  insert into storage.objects(bucket_id, name) values ('dr-documents', p2);
  old := public.dr_attach_document(ea, 'id_card', p2);
  r := r || 'replace old=' || (old = p1)::text || ' (expect true); ';
  begin perform public.dr_attach_document(ea, 'id_card', tb || '/' || ea || '/' || gen_random_uuid() || '.jpg'); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'path in other folder=' || msg || ' (expect bad_file); ';
  select count(*) into n from storage.objects where bucket_id = 'dr-documents'; r := r || 'A sees files=' || n || ' (expect 2); ';

  -- Another school sees nothing and cannot attach to A's student.
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select count(*) into n from storage.objects where bucket_id = 'dr-documents'; r := r || 'B sees A files=' || n || ' (expect 0); ';
  begin perform public.dr_attach_document(ea, 'photo', p1); msg := 'ran'; exception when others then msg := sqlerrm; end;
  r := r || 'B attaches to A student=' || msg || ' (expect not_found); ';
  begin delete from storage.objects where bucket_id = 'dr-documents' and name = p1; get diagnostics n = row_count; msg := n::text; exception when others then msg := left(sqlerrm, 30); end;
  r := r || 'B deletes A file=' || msg || ' (expect 0); ';

  perform set_config('role','anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  select count(*) into n from storage.objects where bucket_id = 'dr-documents'; r := r || 'anon sees=' || n || ' (expect 0); ';
  begin perform public.dr_attach_document(ea, 'photo', p1); msg := 'ran'; exception when others then msg := left(sqlerrm, 17); end;
  r := r || 'anon attach=' || msg || ' (expect permission denied); ';
  perform set_config('role','authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  begin delete from storage.objects where bucket_id = 'dr-documents' and name = p1; get diagnostics n = row_count; msg := n::text; exception when others then msg := left(sqlerrm, 30); end;
  r := r || 'owner deletes old file=' || msg || ' (expect 1); ';

  raise exception 'RESULTS: %', r;
end $t$;
