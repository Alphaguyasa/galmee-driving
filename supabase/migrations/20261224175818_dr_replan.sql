-- dr_replan: what a student still owes is agreed again: other days, other parts, or a lower price. Until now the plan made at
-- registration could not be changed: a student who was given two more weeks stayed "late" on every list and got reminders,
-- and a discount could not be recorded at all (only by stopping the student and letting everything go).
--
-- The parts given are the whole unpaid rest from now on; together with the discount they must be exactly what is owed at that
-- moment, so a payment taken by somebody else in between is noticed (plan_mismatch). Parts already paid stay as they are.
-- A discount needs a reason and lowers the fee; it is no payment. Each agreement is kept in dr_replans, with the plan before.
-- Owner and managers. Reminders about the old parts that have not left yet are taken back.
-- No existing object is changed.

create table public.dr_replans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  enrollment_id uuid not null,
  old_parts jsonb not null,
  new_parts jsonb not null,
  discount numeric(12,2) not null default 0 check (discount >= 0),
  reason text check (char_length(btrim(reason)) between 3 and 200),
  client_ref uuid not null,
  created_by uuid not null default auth.uid(),
  created_by_name text,
  created_at timestamptz not null default now(),
  check (discount = 0 or reason is not null),
  unique (tenant_id, client_ref),
  foreign key (tenant_id, enrollment_id) references public.dr_enrollments(tenant_id, id) on delete cascade
);
create index dr_replans_student_idx on public.dr_replans (tenant_id, enrollment_id, created_at);
alter table public.dr_replans enable row level security;
revoke all on public.dr_replans from anon, authenticated;
grant select on public.dr_replans to authenticated;
create policy dr_replans_sel on public.dr_replans for select to authenticated using (tenant_id = (select private.current_tenant()));

create function private.dr_replan(p_enrollment uuid, p_parts jsonb, p_discount numeric, p_reason text, p_client_ref uuid)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.dr_corrector();
  v_row dr_enrollments%rowtype;
  v_discount numeric := round(coalesce(p_discount, 0), 2);
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_parts jsonb := coalesce(p_parts, '[]'::jsonb);
  v_today date := (now() at time zone 'Africa/Addis_Ababa')::date;
  v_id uuid;
  v_seq int;
  v_sum numeric;
  v_old jsonb;
  v_ids uuid[];
begin
  if p_client_ref is null then raise exception 'bad_ref'; end if;
  v_row := private.dr_lock_enrollment(p_enrollment, v_tenant);
  select id into v_id from dr_replans where tenant_id = v_tenant and client_ref = p_client_ref;
  if found then return v_id; end if;
  if v_row.status = 'withdrawn' then raise exception 'enrollment_not_active'; end if;
  if v_discount < 0 or v_discount > v_row.balance then raise exception 'bad_amount'; end if;
  if char_length(v_reason) not between 3 and 200 or (v_discount > 0 and v_reason is null) then raise exception 'reason_required'; end if;
  if jsonb_typeof(v_parts) <> 'array' or jsonb_array_length(v_parts) > 24 then raise exception 'bad_installments'; end if;
  if exists (select 1 from jsonb_to_recordset(v_parts) x(due_on date, amount numeric)
             where x.due_on is null or x.amount is null or x.amount <= 0 or x.amount <> round(x.amount, 2) or x.due_on < v_today or x.due_on > v_today + 1100) then
    raise exception 'bad_installments';
  end if;
  select coalesce(sum(x.amount), 0) into v_sum from jsonb_to_recordset(v_parts) x(due_on date, amount numeric);
  if v_row.balance <= 0 or v_sum + v_discount <> v_row.balance then raise exception 'plan_mismatch'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('due_on', due_on, 'amount', amount - paid) order by seq), '[]') into v_old
    from dr_installments where enrollment_id = v_row.id and paid < amount;

  -- Waiting reminders about these parts; one message can carry a lesson too, so all of it is written again by the next run.
  with waiting as (
    select n.id from notifications n
     where n.tenant_id = v_tenant and n.status = 'queued' and n.claimed_until is null
       and n.id in (select notification_id from dr_reminders where tenant_id = v_tenant and kind = 'installment' and enrollment_id = v_row.id)
     for update
  ), gone as (
    update notifications n set status = 'skipped' from waiting w where n.id = w.id returning n.id
  )
  select coalesce(array_agg(id), '{}') into v_ids from gone;
  delete from dr_reminders where tenant_id = v_tenant and notification_id = any (v_ids);

  delete from dr_installments where enrollment_id = v_row.id and paid = 0;
  update dr_installments set amount = paid where enrollment_id = v_row.id and paid < amount;
  select coalesce(max(seq), 0) into v_seq from dr_installments where enrollment_id = v_row.id;
  insert into dr_installments (tenant_id, enrollment_id, seq, due_on, amount)
  select v_tenant, v_row.id, v_seq + row_number() over (order by x.due_on, x.amount), x.due_on, x.amount
    from jsonb_to_recordset(v_parts) x(due_on date, amount numeric);

  insert into dr_replans (tenant_id, enrollment_id, old_parts, new_parts, discount, reason, client_ref, created_by, created_by_name)
  values (v_tenant, v_row.id, v_old, v_parts, v_discount, v_reason, p_client_ref, auth.uid(), (select full_name from profiles where user_id = auth.uid()))
  returning id into v_id;
  if v_discount > 0 then
    insert into credit_ledger (tenant_id, customer_id, type, amount, note, ref_table, ref_id, user_id)
    values (v_tenant, v_row.customer_id, 'repayment', v_discount, 'discount, no money received', 'dr_replans', v_id, auth.uid());
    update dr_enrollments set fee = fee - v_discount where id = v_row.id;
  end if;
  return v_id;
end $$;
revoke all on function private.dr_replan(uuid, jsonb, numeric, text, uuid) from public, anon;
grant execute on function private.dr_replan(uuid, jsonb, numeric, text, uuid) to authenticated;
create function public.dr_replan(p_enrollment uuid, p_parts jsonb, p_discount numeric, p_reason text, p_client_ref uuid)
returns uuid language sql security invoker set search_path = public, private as $$ select private.dr_replan(p_enrollment, p_parts, p_discount, p_reason, p_client_ref) $$;
revoke all on function public.dr_replan(uuid, jsonb, numeric, text, uuid) from public, anon;
grant execute on function public.dr_replan(uuid, jsonb, numeric, text, uuid) to authenticated;

-- The read-only rules of an unpaid school cover the new table too.
do $$ begin
  if to_regprocedure('private.apply_write_locks()') is not null then perform private.apply_write_locks(); end if;
  if to_regprocedure('private.apply_hold_policies()') is not null then perform private.apply_hold_policies(); end if;
end $$;
