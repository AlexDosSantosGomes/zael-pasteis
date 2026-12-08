-- Active Zael staff can view delivery orders; status changes go through a role-checked RPC.
create or replace function public.is_zael_active_employee()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists(
    select 1 from public.employees
    where user_id = auth.uid() and is_active = true
  );
$$;
revoke all on function public.is_zael_active_employee() from public, anon;
grant execute on function public.is_zael_active_employee() to authenticated;

drop policy if exists "Active employees can read delivery orders" on public.orders;
create policy "Active employees can read delivery orders"
on public.orders for select to authenticated
using (public.is_zael_active_employee());

drop policy if exists "Active employees can read delivery order items" on public.order_items;
create policy "Active employees can read delivery order items"
on public.order_items for select to authenticated
using (
  exists (
    select 1 from public.orders o
    where o.id = order_items.order_id
  ) and public.is_zael_active_employee()
);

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
begin
  select role into v_role
  from public.employees
  where user_id = auth.uid() and is_active = true;

  if v_role is null then
    raise exception 'Funcionário sem acesso ativo.';
  end if;

  if p_status not in ('pending','accepted','preparing','out_for_delivery','delivered','cancelled') then
    raise exception 'Status inválido.';
  end if;

  select status, order_number into v_old_status, v_order_number
  from public.orders where id = p_order_id for update;

  if not found then raise exception 'Pedido não encontrado.'; end if;

  if v_role = 'admin' then
    if v_old_status = 'delivered' and p_status = 'cancelled' then
      raise exception 'Um pedido entregue não pode ser cancelado.';
    end if;
  elsif v_role = 'courier' then
    if not (v_old_status = 'out_for_delivery' and p_status = 'delivered') then
      raise exception 'Entregadores só podem marcar como entregue pedidos que já saíram para entrega.';
    end if;
  elsif v_role in ('attendant','manager') then
    if v_old_status = 'delivered' and p_status = 'cancelled' then
      raise exception 'Um pedido entregue não pode ser cancelado.';
    end if;
    if v_old_status = 'cancelled' and p_status <> 'cancelled' then
      raise exception 'Um pedido cancelado não pode ser reativado.';
    end if;
  else
    raise exception 'Função sem permissão para alterar pedidos.';
  end if;

  update public.orders set status = p_status, updated_at = now() where id = p_order_id;
  return jsonb_build_object('success', true, 'order_number', v_order_number, 'status', p_status);
end;
$$;

revoke all on function public.zael_update_order_status(uuid,text) from public, anon;
grant execute on function public.zael_update_order_status(uuid,text) to authenticated;
