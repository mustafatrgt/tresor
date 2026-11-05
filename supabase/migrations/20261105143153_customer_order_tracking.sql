-- Opaque capability, independent from public order numbers and checkout idempotency.
alter table public.store_orders add column tracking_code uuid not null default gen_random_uuid();
create unique index store_orders_tracking_code on public.store_orders(tracking_code);

create or replace function store_private.create_test_order(input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_user uuid := auth.uid(); v_email text; v_key uuid; v_fingerprint text;
 v_order public.store_orders%rowtype; v_item jsonb; v_config jsonb; v_lines jsonb := '[]';
 v_product public.store_products%rowtype; v_price integer; v_qty integer; v_total bigint := 0;
 v_name text; v_sku text; v_id text; v_content text; v_capacity integer; v_address jsonb;
 v_pickup boolean := coalesce(input->>'fulfillment','delivery')='pickup'; v_discount integer := 0;
 v_locale text := case when input->>'locale'='en' then 'en' else 'tr' end;
begin
 if octet_length(input::text)>100000 or jsonb_typeof(input->'items') is distinct from 'array'
    or jsonb_array_length(input->'items') not between 1 and 50 then
   raise exception 'Invalid cart' using errcode='22023';
 end if;
 if coalesce(input->>'fulfillment','delivery') not in ('delivery','pickup') then raise exception 'Invalid fulfillment' using errcode='22023'; end if;
 v_key := (input->>'key')::uuid;
 if v_key is null then raise exception 'Missing checkout key' using errcode='22023'; end if;
 v_fingerprint := md5(input::text);
 perform pg_advisory_xact_lock(hashtext(v_key::text));
 select * into v_order from public.store_orders where idempotency_key=v_key;
 if found then
  if v_order.user_id is distinct from v_user or v_order.checkout_fingerprint is distinct from v_fingerprint then
   raise exception 'Checkout key conflict' using errcode='22023';
  end if;
  return jsonb_build_object('reference','TEST-'||v_order.number,'total',v_order.total_cents,'trackingCode',v_order.tracking_code);
 end if;
 v_address:=input->'address';
 if jsonb_typeof(v_address) is distinct from 'object'
  or coalesce(char_length(trim(v_address->>'name')),0) not between 2 and 100
  or coalesce(v_address->>'phone','') !~ '^[+0-9 ().-]{10,24}$'
  or char_length(regexp_replace(v_address->>'phone','[^0-9]','','g')) not between 10 and 15
  or coalesce(v_address->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  or (v_address->>'date')::date < (now() at time zone 'Europe/Istanbul')::date
  or (v_address->>'date')::date > (now() at time zone 'Europe/Istanbul')::date + 365 then
  raise exception 'Invalid contact or date' using errcode='22023';
 end if;
 if not v_pickup then
  perform 1 from public.store_delivery_areas where id=v_address->>'areaId' and active
   and city=v_address->>'city' and district=v_address->>'district' and neighborhood=v_address->>'neighborhood' for share;
  if not found then raise exception 'Delivery area unavailable' using errcode='22023'; end if;
  if coalesce(char_length(trim(v_address->>'street')),0) not between 2 and 400
   or char_length(coalesce(v_address->>'buildingNo',''))>32
   or char_length(coalesce(v_address->>'floor',''))>16
   or char_length(coalesce(v_address->>'apartmentNo',''))>16 then
   raise exception 'Invalid delivery address' using errcode='22023';
  end if;
 else
  -- Pickup has contact details only; never save stale delivery fields as a pickup address.
  v_address:=jsonb_build_object('name',v_address->>'name','phone',v_address->>'phone','date',v_address->>'date','hidePrice',v_address->'hidePrice');
 end if;
 if v_user is null then v_email:=lower(trim(input->>'email'));
 else
  select lower(email) into v_email from auth.users where id=v_user and email_confirmed_at is not null;
 end if;
 if coalesce(v_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(v_email)>150 then
  raise exception 'Invalid email' using errcode='22023';
 end if;
 for v_item in select value from jsonb_array_elements(input->'items') loop
  if coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' then raise exception 'Invalid quantity' using errcode='22023'; end if;
  v_qty:=(v_item->>'quantity')::integer;
  if v_qty not between 1 and 20 or char_length(coalesce(v_item->>'message',''))>120 then raise exception 'Invalid line' using errcode='22023'; end if;
  v_id:=v_item->>'productId'; v_config:=v_item->'config';
  if v_id='custom' then
   if jsonb_typeof(v_config) is distinct from 'object'
     or coalesce(v_config->>'occasion','') not in ('teachers','mothers','valentines','birthday','anniversary')
     or coalesce(v_config->>'color','') not in ('green','pink','red','burgundy')
     or coalesce(v_config->>'size','') not in ('small','medium','large')
     or jsonb_typeof(v_config->'contents') is distinct from 'array'
     or coalesce(char_length(v_config->>'message'),121)>120 then raise exception 'Invalid box' using errcode='22023'; end if;
   v_price:=case v_config->>'size' when 'small' then 65000 when 'medium' then 85000 else 105000 end;
   v_capacity:=case v_config->>'size' when 'small' then 2 when 'medium' then 3 else 4 end;
   if jsonb_array_length(v_config->'contents') not between 1 and v_capacity
     or (select count(distinct value) from jsonb_array_elements_text(v_config->'contents'))<>jsonb_array_length(v_config->'contents') then
    raise exception 'Invalid box contents' using errcode='22023'; end if;
   for v_content in select value from jsonb_array_elements_text(v_config->'contents') loop
    if v_content not in ('macarons','chocolate','flowers','candle','rose') then raise exception 'Unknown box content' using errcode='22023'; end if;
    v_price:=v_price+case v_content when 'macarons' then 45000 when 'chocolate' then 35000 when 'flowers' then 30000 when 'candle' then 25000 else 20000 end;
   end loop;
   v_name:=case when v_locale='tr' then 'Özel tasarım kutu' else 'Custom gift box' end; v_sku:='CUSTOM';
  else
   if v_config is not null and v_config <> 'null'::jsonb then raise exception 'Unexpected configuration' using errcode='22023'; end if;
   select * into v_product from public.store_products where id=v_id and status='active' for share;
   if not found then raise exception 'Product unavailable' using errcode='22023'; end if;
   v_price:=v_product.price_cents; v_sku:=v_product.sku;
   select name into v_name from public.store_product_translations where product_id=v_id order by (locale=v_locale) desc,(locale='tr') desc limit 1;
   v_name:=coalesce(v_name,v_sku);
  end if;
  v_total:=v_total+v_price::bigint*v_qty;
  if v_total>999999999 then raise exception 'Cart total too large' using errcode='22023'; end if;
  v_lines:=v_lines||jsonb_build_array(jsonb_build_object('id',case when v_id='custom' then null else v_id end,'sku',v_sku,'name',v_name,'price',v_price,'quantity',v_qty,'configuration',jsonb_build_object('box',v_config,'message',coalesce(v_item->>'message',''))));
 end loop;
 v_discount:=case when v_pickup then least(10000,v_total)::integer else 0 end;
 if coalesce(input->>'expectedTotal','') !~ '^[0-9]{1,9}$' or (input->>'expectedTotal')::integer<>v_total-v_discount then
  raise exception 'Cart price changed' using errcode='22023';
 end if;
 insert into public.store_orders(user_id,idempotency_key,status,payment_status,subtotal_cents,discount_cents,delivery_address,email,is_test,checkout_fingerprint,fulfillment_method)
 values(v_user,v_key,'draft','unpaid',v_total::integer,v_discount,v_address,v_email,true,v_fingerprint,case when v_pickup then 'pickup' else 'delivery' end) returning * into v_order;
 insert into public.store_order_items(order_id,product_id,sku_snapshot,name_snapshot,unit_price_cents,quantity,configuration)
 select v_order.id,x->>'id',x->>'sku',x->>'name',(x->>'price')::integer,(x->>'quantity')::integer,x->'configuration' from jsonb_array_elements(v_lines) x;
 insert into public.store_order_events(order_id,status,note,actor_id) values(v_order.id,'draft','TEST: no payment or delivery scheduled',v_user);
 if not v_pickup and v_user is not null and input->>'saveAddress'='true' then
  -- Preserve past orders as immutable address snapshots; only save a deduplicated address book entry.
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  if not exists(select 1 from public.store_addresses where user_id=v_user and recipient=v_address->>'name' and phone=v_address->>'phone' and street=v_address->>'street' and city=v_address->>'city' and district=v_address->>'district' and neighborhood=v_address->>'neighborhood' and coalesce(building_no,'')=trim(coalesce(v_address->>'buildingNo','')) and coalesce(floor,'')=trim(coalesce(v_address->>'floor','')) and coalesce(apartment_no,'')=trim(coalesce(v_address->>'apartmentNo','')))
   and (select count(*) from public.store_addresses where user_id=v_user)<50 then
   insert into public.store_addresses(user_id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no)
   values(v_user,case when v_locale='tr' then 'Teslimat adresi' else 'Delivery address' end,v_address->>'name',v_address->>'phone',v_address->>'street',v_address->>'city',v_address->>'district',v_address->>'neighborhood',nullif(trim(v_address->>'buildingNo'),''),nullif(trim(v_address->>'floor'),''),nullif(trim(v_address->>'apartmentNo'),''));
  end if;
 end if;
 return jsonb_build_object('reference','TEST-'||v_order.number,'total',v_order.total_cents,'trackingCode',v_order.tracking_code);
end;
$$;

-- Guest access is authorised only by possession of the random tracking code AND
-- matching reference. Never return contact data, addresses or internal notes.
create function store_private.track_order(p_reference text,p_code uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('reference',case when o.is_test then 'TEST-' else '#' end||o.number,
 'status',o.status,'paymentStatus',o.payment_status,'total',o.total_cents,
 'isTest',o.is_test,'method',o.fulfillment_method,'createdAt',o.created_at,
 'preferredDate',o.delivery_address->>'date',
 'items',coalesce((select jsonb_agg(jsonb_build_object('name',i.name_snapshot,'quantity',i.quantity) order by i.id) from public.store_order_items i where i.order_id=o.id),'[]'::jsonb))
 from public.store_orders o where o.tracking_code=p_code
 and upper(btrim(p_reference))=(case when o.is_test then 'TEST-' else '#' end||o.number)
$$;
revoke all on function store_private.track_order(text,uuid) from public,anon,authenticated;
grant execute on function store_private.track_order(text,uuid) to anon,authenticated;
create function public.store_track_order(p_reference text,p_code uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select store_private.track_order(p_reference,p_code) $$;
revoke all on function public.store_track_order(text,uuid) from public,anon,authenticated;
grant execute on function public.store_track_order(text,uuid) to anon,authenticated;
