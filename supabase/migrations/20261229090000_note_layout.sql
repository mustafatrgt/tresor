-- Preserve the customer's line breaks and type size with each order line.
-- Keep the existing checkout implementation and all its stock/payment checks.
do $migration$
declare
  body text := pg_get_functiondef('store_private.create_test_order(jsonb)'::regprocedure);
  needle text := $old$'message',coalesce(v_item->>'message','')$old$;
begin
  if strpos(body,'''noteLayout''')>0 then return; end if;
  if array_length(string_to_array(body,needle),1)<>2 then
    raise exception 'Unexpected checkout function. Review order line construction.';
  end if;
  execute replace(body,needle,needle || $new$,'noteLayout',
    case when jsonb_typeof(v_item->'noteLayout')='object'
      and length((v_item->'noteLayout')::text)<=1500
      and v_item#>>'{noteLayout,version}'='1'
      and jsonb_typeof(v_item#>'{noteLayout,lines}')='array'
    then jsonb_build_object('version',1,'kind',v_item#>'{noteLayout,kind}',
      'size',v_item#>'{noteLayout,size}','lines',v_item#>'{noteLayout,lines}') end$new$);
end
$migration$;
