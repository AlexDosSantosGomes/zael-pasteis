-- Restrict employee status transitions by role and keep the cash ledger in sync.
create or replace function public.zael_update_order_status(
  p_order_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text;
  v_old_status text;
  v_order_number bigint;
  v_allowed boolean := false;
begin
  select role into v_role
  from public.employees
  where user_id = auth.uid() and is_active = true;

  if v_role is null then raise exception 'Funcionário sem acesso ativo.'; end if;
  if p_status not in ('pending','accepted','preparing','out_for_delivery','delivered','cancelled') then
    raise exception 'Status inválido.';
  end if;

  select status, order_number into v_old_status, v_order_number
  from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;

  if v_role = 'admin' then
    v_allowed := not (v_old_status = 'delivered' and p_status = 'cancelled')
      and not (v_old_status = 'cancelled' and p_status <> 'cancelled');
  elsif v_role = 'courier' then
    v_allowed := v_old_status = 'out_for_delivery' and p_status = 'delivered';
  elsif v_role = 'attendant' then
    v_allowed := (v_old_status = 'pending' and p_status in ('accepted','cancelled'))
      or (v_old_status = 'accepted' and p_status in ('preparing','cancelled'))
      or (v_old_status = 'preparing' and p_status in ('out_for_delivery','cancelled'));
  end if;

  if not v_allowed then
    raise exception 'Você não tem permissão para fazer essa mudança de status.';
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  return jsonb_build_object('success', true, 'order_number', v_order_number, 'status', p_status);
end;
$$;
revoke all on function public.zael_update_order_status(uuid,text) from public, anon;
grant execute on function public.zael_update_order_status(uuid,text) to authenticated;

create or replace function public.zael_record_expense_in_cash()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_session_id uuid;
begin
  select id into v_session_id
  from public.cash_sessions
  where closed_at is null
  order by opened_at desc
  limit 1
  for update;

  if v_session_id is not null then
    insert into public.cash_entries(
      cash_session_id, entry_type, payment_method, amount, description
    ) values (
      v_session_id, 'expense', new.payment_method, new.amount,
      'Despesa: ' || new.description
    );
  end if;
  return new;
end;
$$;

drop trigger if exists zael_expense_cash_trigger on public.expenses;
create trigger zael_expense_cash_trigger
after insert on public.expenses
for each row execute function public.zael_record_expense_in_cash();
