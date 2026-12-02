-- dr_document_files: scanned student documents in Storage (M-next "Storage bucket + upload on student card").
-- One private bucket and one file per document kind per student, nothing more.
--
-- Path: "dr-documents/<tenant_id>/<enrollment_id>/<uuid>.<jpg|png|webp|pdf>".
-- Storage rules (same shape as the live sc-student-photos / galmee-imports policies):
--  * upload: any role of the school (the desk collects documents), only in its own business folder,
--    only for one of its own students, and only names of exactly that shape;
--  * read: anyone in the school; delete: owners and managers only (same rule as dr_documents rows);
--  * no update policy: a new scan is a new file; anon gets nothing.
-- The bucket caps size at 3 MB and allows only JPEG, PNG, WebP and PDF.
-- dr_documents gets a nullable file_path, written only by dr_attach_document, which checks the
-- path belongs to this school and student and that the file was really uploaded.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dr-documents', 'dr-documents', false, 3145728, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists dr_documents_files_insert on storage.objects;
create policy dr_documents_files_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dr-documents'
    and (storage.foldername(name))[1] = (select private.current_tenant())::text
    and name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$'
    and exists (
      select 1 from public.dr_enrollments e
      where e.tenant_id = (select private.current_tenant()) and e.id::text = (storage.foldername(name))[2]
    )
  );

drop policy if exists dr_documents_files_select on storage.objects;
create policy dr_documents_files_select on storage.objects for select to authenticated
  using (
    bucket_id = 'dr-documents'
    and (storage.foldername(name))[1] = (select private.current_tenant())::text
  );

drop policy if exists dr_documents_files_delete on storage.objects;
create policy dr_documents_files_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'dr-documents'
    and (storage.foldername(name))[1] = (select private.current_tenant())::text
    and (select private.current_app_role()) in ('owner','manager')
  );

alter table public.dr_documents add column file_path text;
alter table public.dr_documents add constraint dr_documents_file_path_check check (
  file_path is null or (
    split_part(file_path, '/', 1) = tenant_id::text
    and split_part(file_path, '/', 2) = enrollment_id::text
    and file_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$'
  )
);

-- Marks a document received and links its scan. Returns the scan it replaced (null when none),
-- so the app can remove the old file (owners/managers only, by the storage delete rule).
create function private.dr_attach_document(p_enrollment uuid, p_kind text, p_path text)
returns text language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_require_tenant();
  v_old text;
begin
  if p_kind not in ('id_card','photo','medical','education') then raise exception 'bad_document'; end if;
  perform 1 from dr_enrollments where id = p_enrollment and tenant_id = v_tenant;
  if not found then raise exception 'not_found'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> v_tenant::text or split_part(p_path, '/', 2) <> p_enrollment::text
     or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf)$' then
    raise exception 'bad_file';
  end if;
  perform 1 from storage.objects where bucket_id = 'dr-documents' and name = p_path;
  if not found then raise exception 'file_missing'; end if;
  select file_path into v_old from dr_documents where enrollment_id = p_enrollment and kind = p_kind and tenant_id = v_tenant for update;
  insert into dr_documents (tenant_id, enrollment_id, kind, file_path, received_by)
    values (v_tenant, p_enrollment, p_kind, p_path, auth.uid())
    on conflict (enrollment_id, kind) do update set file_path = excluded.file_path, received_at = now(), received_by = excluded.received_by;
  return nullif(v_old, p_path);
end $$;

create function public.dr_attach_document(p_enrollment uuid, p_kind text, p_path text)
returns text language sql security invoker set search_path = public, private as $$ select private.dr_attach_document(p_enrollment, p_kind, p_path) $$;

revoke all on function private.dr_attach_document(uuid, text, text) from public, anon;
revoke all on function public.dr_attach_document(uuid, text, text) from public, anon;
grant execute on function private.dr_attach_document(uuid, text, text) to authenticated;
grant execute on function public.dr_attach_document(uuid, text, text) to authenticated;
