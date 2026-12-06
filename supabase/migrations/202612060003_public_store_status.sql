-- Expose only non-sensitive storefront status; employee and customer data stay private.
create or replace function public.zael_public_store_status()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'store_name', store_name,
    'is_open', is_open,
    'opening_message', opening_message,
    'delivery_fee', delivery_fee,
    'minimum_order', minimum_order
  )
  from public.store_settings
  order by created_at asc
  limit 1;
$$;

revoke all on function public.zael_public_store_status() from public;
grant execute on function public.zael_public_store_status() to anon, authenticated;
