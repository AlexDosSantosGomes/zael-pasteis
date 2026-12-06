-- Public checkout is handled only by the server-side Edge Function.
-- The browser must never receive a service-role key or write directly to orders.

insert into public.store_settings (store_name, delivery_fee, minimum_order, is_open)
select 'Zael Pastéis', 0, 0, false
where not exists (select 1 from public.store_settings);

create sequence if not exists public.zael_order_number_seq start with 1001;

alter table public.orders
  alter column order_number set default nextval('public.zael_order_number_seq');

select setval(
  'public.zael_order_number_seq',
  greatest(coalesce((select max(order_number) from public.orders), 1000), 1000),
  true
);

create or replace function public.zael_create_delivery_order(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.store_settings%rowtype;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number bigint;
  v_subtotal numeric(12,2) := 0;
  v_delivery_fee numeric(12,2) := 0;
  v_minimum_order numeric(12,2) := 0;
  v_total numeric(12,2);
  v_payment text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_line_total numeric(12,2);
  v_count integer := 0;
  v_name text;
  v_phone text;
  v_street text;
  v_number text;
  v_neighborhood text;
  v_city text;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Pedido inválido.';
  end if;

  v_name := nullif(btrim(p_payload->>'customer_name'), '');
  v_phone := nullif(btrim(p_payload->>'customer_phone'), '');
  v_street := nullif(btrim(p_payload->>'street'), '');
  v_number := nullif(btrim(p_payload->>'number'), '');
  v_neighborhood := nullif(btrim(p_payload->>'neighborhood'), '');
  v_city := nullif(btrim(p_payload->>'city'), '');
  v_payment := lower(coalesce(p_payload->>'payment_method', ''));

  if v_name is null or length(v_name) > 100
     or v_phone is null or length(v_phone) < 8 or length(v_phone) > 24
     or v_street is null or length(v_street) > 160
     or v_number is null or length(v_number) > 30
     or v_neighborhood is null or length(v_neighborhood) > 100
     or v_city is null or length(v_city) > 100 then
    raise exception 'Preencha corretamente nome, telefone e endereço.';
  end if;

  if v_payment not in ('cash', 'pix', 'card') then
    raise exception 'Forma de pagamento inválida.';
  end if;

  if coalesce(jsonb_typeof(p_payload->'items'), '') <> 'array' then
    raise exception 'Carrinho inválido.';
  end if;
  if jsonb_array_length(p_payload->'items') < 1 or jsonb_array_length(p_payload->'items') > 30 then
    raise exception 'Carrinho inválido.';
  end if;

  select * into v_settings
  from public.store_settings
  order by created_at asc
  limit 1;

  if not found or not v_settings.is_open then
    raise exception 'A loja está fechada no momento.';
  end if;

  v_delivery_fee := greatest(coalesce(v_settings.delivery_fee, 0), 0);
  v_minimum_order := greatest(coalesce(v_settings.minimum_order, 0), 0);

  for v_item in select value from jsonb_array_elements(p_payload->'items')
  loop
    v_count := v_count + 1;
    if nullif(v_item->>'product_id','') is null
       or coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' then
      raise exception 'Item do carrinho inválido.';
    end if;

    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Quantidade inválida.';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid
    for share;

    if not found or not v_product.is_available then
      raise exception 'Um dos produtos não está disponível. Atualize o cardápio.';
    end if;

    v_line_total := round(v_product.price * v_quantity, 2);
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if v_subtotal < v_minimum_order then
    raise exception 'O pedido mínimo é R$ %.', to_char(v_minimum_order, 'FM999G999G990D00');
  end if;

  v_total := v_subtotal + v_delivery_fee;

  insert into public.customers(name, phone)
  values (v_name, v_phone)
  returning id into v_customer_id;

  insert into public.orders (
    customer_id, customer_name, customer_phone,
    delivery_street, delivery_number, delivery_complement,
    delivery_neighborhood, delivery_city, delivery_state,
    delivery_postal_code, delivery_reference,
    subtotal, delivery_fee, discount, total,
    payment_method, change_for, notes, status
  ) values (
    v_customer_id, v_name, v_phone,
    v_street, v_number, nullif(btrim(p_payload->>'complement'), ''),
    v_neighborhood, v_city, nullif(btrim(p_payload->>'state'), ''),
    nullif(btrim(p_payload->>'postal_code'), ''),
    nullif(btrim(p_payload->>'reference'), ''),
    v_subtotal, v_delivery_fee, 0, v_total,
    v_payment,
    case when v_payment = 'cash' and coalesce(p_payload->>'change_for','') ~ '^[0-9]+([.][0-9]{1,2})?$'
      then (p_payload->>'change_for')::numeric else null end,
    nullif(left(btrim(coalesce(p_payload->>'notes','')), 500), ''),
    'pending'
  )
  returning id, order_number into v_order_id, v_order_number;

  for v_item in select value from jsonb_array_elements(p_payload->'items')
  loop
    select * into v_product
    from public.products
    where id = (v_item->>'product_id')::uuid;

    v_quantity := (v_item->>'quantity')::integer;
    v_line_total := round(v_product.price * v_quantity, 2);

    insert into public.order_items (
      order_id, product_id, product_name, quantity, unit_price, line_total
    ) values (
      v_order_id, v_product.id, v_product.name, v_quantity, v_product.price, v_line_total
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'total', v_total,
    'status', 'pending'
  );
end;
$$;

revoke all on function public.zael_create_delivery_order(jsonb) from public, anon, authenticated;
grant execute on function public.zael_create_delivery_order(jsonb) to service_role;


-- Inventory movements are performed atomically and only by an active Zael admin.
create or replace function public.zael_record_inventory_movement(
  p_inventory_item_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_reason text default null,
  p_unit_cost numeric default null
)
returns numeric
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_item public.inventory_items%rowtype;
  v_next numeric;
begin
  if not public.is_zael_admin() then
    raise exception 'Acesso não autorizado.';
  end if;
  if p_movement_type not in ('entry', 'exit', 'waste', 'adjustment')
     or p_quantity is null or p_quantity <= 0 then
    raise exception 'Movimentação inválida.';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_inventory_item_id and is_active = true
  for update;

  if not found then raise exception 'Ingrediente não encontrado ou inativo.'; end if;

  if p_movement_type = 'entry' then
    v_next := v_item.quantity + p_quantity;
  else
    v_next := v_item.quantity - p_quantity;
  end if;

  if v_next < 0 then raise exception 'Estoque insuficiente para essa saída.'; end if;

  update public.inventory_items
  set quantity = v_next,
      unit_cost = coalesce(p_unit_cost, unit_cost),
      updated_at = now()
  where id = p_inventory_item_id;

  insert into public.inventory_movements (
    inventory_item_id, movement_type, quantity, unit_cost, reason
  ) values (
    p_inventory_item_id, p_movement_type, p_quantity,
    coalesce(p_unit_cost, v_item.unit_cost), nullif(left(btrim(coalesce(p_reason,'')),250),'')
  );

  return v_next;
end;
$$;

revoke all on function public.zael_record_inventory_movement(uuid,text,numeric,text,numeric) from public, anon;
grant execute on function public.zael_record_inventory_movement(uuid,text,numeric,text,numeric) to authenticated;
