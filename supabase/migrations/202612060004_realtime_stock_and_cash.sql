-- Enable event-driven order updates without polling.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- Track automatic recipe-based ingredient deductions per order.
create table if not exists public.order_inventory_deductions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id),
  quantity numeric(12,3) not null check (quantity > 0),
  reversed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(order_id, inventory_item_id)
);
alter table public.order_inventory_deductions enable row level security;
revoke all on public.order_inventory_deductions from anon, authenticated;

create or replace function public.zael_apply_order_inventory()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_deduction record;
  v_balance numeric;
begin
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Um pedido cancelado não pode ser reativado.';
  end if;
  if old.status = 'delivered' and new.status = 'cancelled' then
    raise exception 'Um pedido entregue não pode ser cancelado por este painel.';
  end if;

  if new.status in ('accepted','preparing','out_for_delivery')
     and old.status = 'pending' then
    for v_deduction in
      select pr.inventory_item_id, sum(pr.quantity_required * oi.quantity)::numeric(12,3) as quantity
      from public.order_items oi
      join public.product_recipes pr on pr.product_id = oi.product_id
      where oi.order_id = new.id
      group by pr.inventory_item_id
    loop
      select quantity into v_balance
      from public.inventory_items
      where id = v_deduction.inventory_item_id and is_active = true
      for update;

      if not found then
        raise exception 'Um ingrediente da ficha técnica está inativo ou não existe.';
      end if;
      if v_balance < v_deduction.quantity then
        raise exception 'Estoque insuficiente para aceitar o pedido.';
      end if;

      update public.inventory_items
      set quantity = quantity - v_deduction.quantity, updated_at = now()
      where id = v_deduction.inventory_item_id;

      insert into public.order_inventory_deductions(order_id, inventory_item_id, quantity)
      values(new.id, v_deduction.inventory_item_id, v_deduction.quantity);

      insert into public.inventory_movements(
        inventory_item_id, movement_type, quantity, reason, order_id
      ) values (
        v_deduction.inventory_item_id, 'exit', v_deduction.quantity,
        'Consumo automático do pedido #' || new.order_number, new.id
      );
    end loop;
  end if;

  if new.status = 'cancelled'
     and old.status in ('accepted','preparing','out_for_delivery') then
    for v_deduction in
      select id, inventory_item_id, quantity
      from public.order_inventory_deductions
      where order_id = new.id and reversed_at is null
      for update
    loop
      update public.inventory_items
      set quantity = quantity + v_deduction.quantity, updated_at = now()
      where id = v_deduction.inventory_item_id;

      insert into public.inventory_movements(
        inventory_item_id, movement_type, quantity, reason, order_id
      ) values (
        v_deduction.inventory_item_id, 'entry', v_deduction.quantity,
        'Estorno do pedido cancelado #' || new.order_number, new.id
      );

      update public.order_inventory_deductions
      set reversed_at = now()
      where id = v_deduction.id;
    end loop;
  end if;

  return new;
end;
$$;

drop trigger if exists zael_order_inventory_trigger on public.orders;
create trigger zael_order_inventory_trigger
before update of status on public.orders
for each row execute function public.zael_apply_order_inventory();

-- Record delivered sales in the currently open cash session, if one exists.
create or replace function public.zael_record_delivered_sale()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_session_id uuid;
begin
  if new.status = 'delivered' and old.status <> 'delivered' then
    select id into v_session_id
    from public.cash_sessions
    where closed_at is null
    order by opened_at desc
    limit 1
    for update;

    if v_session_id is not null then
      insert into public.cash_entries(
        cash_session_id, order_id, entry_type, payment_method, amount, description
      ) values (
        v_session_id, new.id, 'sale', new.payment_method, new.total,
        'Pedido #' || new.order_number
      )
      on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists zael_delivered_sale_trigger on public.orders;
create trigger zael_delivered_sale_trigger
after update of status on public.orders
for each row execute function public.zael_record_delivered_sale();

create unique index if not exists cash_entries_one_sale_per_order_idx
on public.cash_entries(order_id)
where entry_type = 'sale' and order_id is not null;
