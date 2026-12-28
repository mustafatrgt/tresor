-- Store only the cropped print files, never the originals or public URLs.
create table store_private.palais_photos (
 item_id uuid primary key references public.store_order_items(id) on delete cascade,
 photos jsonb not null check(jsonb_typeof(photos)='array' and jsonb_array_length(photos)=4 and octet_length(photos::text)<=1600000)
);
alter table store_private.palais_photos enable row level security;
revoke all on store_private.palais_photos from public,anon,authenticated;

-- Extend the existing atomic checkout without changing pricing, stock or idempotency.
do $migration$
declare
 body text := pg_get_functiondef('store_private.create_test_order(jsonb)'::regprocedure);
 guard text := 'octet_length(input::text)>100000';
 item text := $s$'box',v_config,'occasion'$s$;
 finish text := 'from jsonb_array_elements(v_lines) x;';
begin
 if strpos(body,'''noteLayout''')=0 or strpos(body,guard)=0 or strpos(body,item)=0
    or array_length(string_to_array(body,finish),1)<>2 then raise exception 'Unexpected order function'; end if;
 body:=replace(body,guard,$s$octet_length((input-'palaisFiles')::text)>100000 or octet_length(input::text)>3900000$s$);
 body:=replace(body,item,$s$'photoKey',v_item->>'photoKey','box',v_config,'occasion'$s$);
 execute replace(body,finish,finish||$s$
 if exists(select from public.store_order_items i where i.order_id=v_order.id and i.configuration->>'photoKey' is not null) then
  if exists(select from public.store_order_items i where i.order_id=v_order.id and i.configuration->>'photoKey' is not null
    and (i.product_id is distinct from 'p_da8ef26059f841c985e2c21b10a32562'
      or i.configuration->>'photoKey' !~ '^palais-[0-9a-f-]{36}$')) then raise invalid_parameter_value; end if;
  insert into store_private.palais_photos(item_id,photos)
   select i.id,input->'palaisFiles'->(i.configuration->>'photoKey')
   from public.store_order_items i where i.order_id=v_order.id and i.configuration->>'photoKey' is not null;
 end if;
$s$);
end
$migration$;

create function public.store_palais_checkout(input jsonb) returns jsonb
language sql security invoker set search_path='' as $$select store_private.create_order(input)$$;
revoke all on function public.store_palais_checkout(jsonb) from public;
grant execute on function public.store_palais_checkout(jsonb) to anon, authenticated;

create function public.store_palais_photos(target uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(store_private.can('orders.view'),false) then raise insufficient_privilege; end if;
 return (select photos from store_private.palais_photos where item_id=target);
end $$;
revoke all on function public.store_palais_photos(uuid) from public,anon;
grant execute on function public.store_palais_photos(uuid) to authenticated;
