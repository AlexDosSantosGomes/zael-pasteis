-- Enforce a one-way delivery order state machine for all employee roles.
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

  select status, order_number into v_old_status, v_order_number
  from public.orders where id = p_order_id for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;

  if v_role = 'courier' then
    v_allowed := v_old_status = 'out_for_delivery' and p_status = 'delivered';
  elsif v_role in ('admin','attendant') then
    v_allowed :=
      (v_old_status = 'pending' and p_status in ('accepted','cancelled'))
      or (v_old_status = 'accepted' and p_status in ('preparing','cancelled'))
      or (v_old_status = 'preparing' and p_status in ('out_for_delivery','cancelled'))
      or (v_role = 'admin' and v_old_status = 'out_for_delivery' and p_status in ('delivered','cancelled'));
  end if;

  if not v_allowed then
    raise exception 'Mudança de status não permitida para esta função ou etapa do pedido.';
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  return jsonb_build_object('success', true, 'order_number', v_order_number, 'status', p_status);
end;
$$;
revoke all on function public.zael_update_order_status(uuid,text) from public, anon;
grant execute on function public.zael_update_order_status(uuid,text) to authenticated;
