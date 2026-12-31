-- Existing rows have no reliable insertion order. Leave them unnumbered.
alter table public.store_order_items add column cart_position integer check (cart_position > 0);
create unique index store_order_items_position on public.store_order_items(order_id,cart_position)
 where cart_position is not null;

-- Derive positions from the validated lines, never from a client-supplied field.
do $migration$
declare
 body text := pg_get_functiondef('store_private.create_test_order(jsonb)'::regprocedure);
 columns_sql text := 'insert into public.store_order_items(order_id,product_id,sku_snapshot,name_snapshot,unit_price_cents,quantity,configuration)';
 source_sql text := $s$x->'configuration' from jsonb_array_elements(v_lines) x;$s$;
begin
 if array_length(string_to_array(body,columns_sql),1) is distinct from 2
    or array_length(string_to_array(body,source_sql),1) is distinct from 2 then
  raise exception 'Unexpected order function';
 end if;
 body:=replace(body,columns_sql,replace(columns_sql,'configuration)','configuration,cart_position)'));
 execute replace(body,source_sql,$s$x->'configuration',cart_line_number::integer
   from jsonb_array_elements(v_lines) with ordinality as cart_lines(x,cart_line_number);$s$);
end
$migration$;
