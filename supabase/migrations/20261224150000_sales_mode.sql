-- Sales mode is independent of the storefront maintenance switch and configured payment methods.
alter table public.store_settings add column sales_live boolean not null default false,
 add constraint store_live_requires_method check (not sales_live or transfer_enabled or cod_enabled);

create or replace function public.store_payment_settings_save(p jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 v_accounts jsonb := '[]'; v_account jsonb; v_iban text; k text;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if jsonb_typeof(p->'sales_live') is distinct from 'boolean' or p is null or jsonb_typeof(p) <> 'object'
  or jsonb_typeof(p->'transfer_enabled') <> 'boolean' or jsonb_typeof(p->'cod_enabled') <> 'boolean'
  or jsonb_typeof(p->'vat_rate') <> 'number' or jsonb_typeof(p->'transfer_hours') <> 'number'
  or jsonb_typeof(p->'transfer_accounts') <> 'array' or jsonb_array_length(p->'transfer_accounts') > 5 then
  raise exception 'Invalid input' using errcode='22023';
 end if;
 foreach k in array array['transfer_note_tr','transfer_note_en','cod_note_tr','cod_note_en'] loop
  if jsonb_typeof(p->k) is distinct from 'string' then raise exception 'Invalid input' using errcode='22023'; end if;
 end loop;
 if (p->>'vat_rate') !~ '^[0-9]{1,3}$' or (p->>'vat_rate')::integer > 100
  or (p->>'transfer_hours') !~ '^[0-9]{1,3}$' or (p->>'transfer_hours')::integer not between 1 and 168 then
  raise exception 'Invalid input' using errcode='22023';
 end if;
 for v_account in select value from jsonb_array_elements(p->'transfer_accounts') loop
  v_iban := upper(regexp_replace(coalesce(v_account->>'iban',''),'\s','','g'));
  if jsonb_typeof(v_account) <> 'object'
   or char_length(btrim(coalesce(v_account->>'bank',''))) not between 2 and 60
   or char_length(btrim(coalesce(v_account->>'holder',''))) not between 2 and 100
   or not store_private.valid_iban(v_iban) then
   raise exception 'Invalid bank account' using errcode='22023';
  end if;
  v_accounts := v_accounts || jsonb_build_array(jsonb_build_object('bank',btrim(v_account->>'bank'),'holder',btrim(v_account->>'holder'),'iban',v_iban));
 end loop;
 if (p->>'transfer_enabled')::boolean and jsonb_array_length(v_accounts) = 0 then
  raise exception 'Bank account required' using errcode='22023';
 end if;
 update public.store_settings set
  sales_live = (p->>'sales_live')::boolean,
  vat_rate = (p->>'vat_rate')::smallint,
  transfer_enabled = (p->>'transfer_enabled')::boolean, transfer_accounts = v_accounts,
  transfer_hours = (p->>'transfer_hours')::smallint,
  transfer_note_tr = btrim(p->>'transfer_note_tr'), transfer_note_en = btrim(p->>'transfer_note_en'),
  cod_enabled = (p->>'cod_enabled')::boolean,
  cod_note_tr = btrim(p->>'cod_note_tr'), cod_note_en = btrim(p->>'cod_note_en'),
  updated_at = now(), updated_by = auth.uid()
 where id;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_settings','payments','UPDATE');
end $$;
revoke all on function public.store_payment_settings_save(jsonb) from public, anon;
grant execute on function public.store_payment_settings_save(jsonb) to authenticated;

create or replace function store_private.create_test_order(input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 v_live boolean;
 v_user uuid := auth.uid(); v_email text; v_key uuid; v_fingerprint text;
 v_order public.store_orders%rowtype; v_item jsonb; v_config jsonb; v_lines jsonb := '[]';
 v_product public.store_products%rowtype; v_price integer; v_qty integer; v_total bigint := 0;
 v_name text; v_sku text; v_id text; v_content text; v_capacity integer; v_address jsonb;
 v_pickup boolean := coalesce(input->>'fulfillment','delivery')='pickup'; v_discount integer := 0;
 v_locale text := case when input->>'locale'='en' then 'en' else 'tr' end;
 v_hide_price boolean;
 v_set public.store_product_sets%rowtype; v_set_json jsonb; v_set_bad integer;
 v_has_main boolean := false; v_has_addon boolean := false;
 v_coupon public.store_coupons%rowtype; v_code text; v_coupon_eval jsonb;
begin
 if octet_length(input::text)>100000 or jsonb_typeof(input->'items') is distinct from 'array'
    or jsonb_array_length(input->'items') not between 1 and 50 then
   raise exception 'Invalid cart' using errcode='22023';
 end if;
 if coalesce(input->>'fulfillment','delivery') not in ('delivery','pickup') then raise exception 'Invalid fulfillment' using errcode='22023'; end if;
 v_key := (input->>'key')::uuid;
 if v_key is null then raise exception 'Missing checkout key' using errcode='22023'; end if;
 select sales_live into strict v_live from public.store_settings where id for share;
 v_fingerprint := md5(input::text);
 perform pg_advisory_xact_lock(hashtext(v_key::text));
 select * into v_order from public.store_orders where idempotency_key=v_key;
 if found then
  if v_order.is_test is distinct from (not v_live) or v_order.user_id is distinct from v_user or v_order.checkout_fingerprint is distinct from v_fingerprint then
   raise exception 'Checkout key conflict' using errcode='22023';
  end if;
  return jsonb_build_object('reference',(case when v_order.is_test then 'TEST-' else '#' end)||v_order.number,'total',v_order.total_cents,'trackingCode',v_order.tracking_code);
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
 v_hide_price := coalesce(v_address->>'hidePrice','')='true';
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
  -- Rebuild from known keys only: unknown client keys are never persisted.
  v_address:=jsonb_strip_nulls(jsonb_build_object(
   'name',left(btrim(v_address->>'name'),100),'phone',btrim(v_address->>'phone'),'date',v_address->>'date',
   'street',left(btrim(v_address->>'street'),400),
   'buildingNo',nullif(left(btrim(v_address->>'buildingNo'),32),''),
   'floor',nullif(left(btrim(v_address->>'floor'),16),''),
   'apartmentNo',nullif(left(btrim(v_address->>'apartmentNo'),16),''),
   'city',v_address->>'city','district',v_address->>'district','neighborhood',v_address->>'neighborhood',
   'areaId',v_address->>'areaId','hidePrice',v_hide_price));
 else
  -- Pickup has contact details only; never save stale delivery fields as a pickup address.
  v_address:=jsonb_build_object('name',left(btrim(v_address->>'name'),100),'phone',btrim(v_address->>'phone'),'date',v_address->>'date','hidePrice',v_hide_price);
 end if;
 if v_user is null then v_email:=lower(trim(input->>'email'));
 else
  select lower(email) into v_email from auth.users where id=v_user and email_confirmed_at is not null;
 end if;
 if coalesce(v_email,'') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(v_email)>150 then
  raise exception 'Invalid email' using errcode='22023';
 end if;
 -- Abuse limit: at most 5 new orders per email per rolling hour (idempotent replays above are free).
 -- PT429 is surfaced by PostgREST as HTTP 429.
 perform pg_advisory_xact_lock(hashtext('store_order_email:'||v_email));
 if (select count(*) from public.store_orders where email=v_email and created_at>now()-interval '1 hour')>=5 then
  raise exception 'Too many orders for this email; try again later' using errcode='PT429';
 end if;
 for v_item in select value from jsonb_array_elements(input->'items') loop
  if coalesce(v_item->>'quantity','') !~ '^[0-9]{1,2}$' then raise exception 'Invalid quantity' using errcode='22023'; end if;
  v_qty:=(v_item->>'quantity')::integer;
  if v_qty not between 1 and 20 or char_length(coalesce(v_item->>'message',''))>120 then raise exception 'Invalid line' using errcode='22023'; end if;
  if v_item ? 'occasion' and (jsonb_typeof(v_item->'occasion') is distinct from 'string' or (v_item->>'occasion') not in ('teachers','mothers','valentines','birthday','anniversary','babalar-gunu','doktorlar-gunu','hemsireler-gunu','kadinlar-gunu','eczacilar-gunu','dis-hekimleri-gunu','muhendisler-gunu','avukatlar-gunu','polisler-gunu','veteriner-hekimler-gunu','yilbasi','ramazan-bayrami','kurban-bayrami','mezuniyet','soz-nisan','dugun-nikah','dostluk-gunu','buyuklerimize-ozel')) then raise exception 'Invalid occasion' using errcode='22023'; end if;
  v_id:=v_item->>'productId'; v_config:=v_item->'config'; v_set_json:=null;
  if v_id='custom' then
   if jsonb_typeof(v_config) is distinct from 'object'
     or coalesce(v_config->>'occasion','') not in ('teachers','mothers','valentines','birthday','anniversary','babalar-gunu','doktorlar-gunu','hemsireler-gunu','kadinlar-gunu','eczacilar-gunu','dis-hekimleri-gunu','muhendisler-gunu','avukatlar-gunu','polisler-gunu','veteriner-hekimler-gunu','yilbasi','ramazan-bayrami','kurban-bayrami','mezuniyet','soz-nisan','dugun-nikah','dostluk-gunu','buyuklerimize-ozel')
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
   -- Persist only the validated box selection; extra client keys are dropped.
   v_config:=jsonb_build_object('occasion',v_config->>'occasion','color',v_config->>'color','size',v_config->>'size',
    'contents',(select jsonb_agg(c.value order by c.ord) from jsonb_array_elements_text(v_config->'contents') with ordinality c(value,ord)),
    'message',left(btrim(v_config->>'message'),120));
   v_name:=case when v_locale='tr' then 'Özel tasarım kutu' else 'Custom gift box' end; v_sku:='CUSTOM';
   v_has_main:=true;
  elsif v_item ? 'setId' then
   if v_config is not null and v_config <> 'null'::jsonb then raise exception 'Unexpected configuration' using errcode='22023'; end if;
   v_config:=null;
   if coalesce(v_item->>'setId','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Invalid set' using errcode='22023'; end if;
   select * into v_set from public.store_product_sets where id=(v_item->>'setId')::uuid and product_id=v_id and active for share;
   if not found then raise exception 'Set unavailable' using errcode='22023'; end if;
   select * into v_product from public.store_products where id=v_id and status='active' and kind<>'addon' for share;
   if not found then raise exception 'Product unavailable' using errcode='22023'; end if;
   -- Every add-on in the set must still be on sale; the set's contents are kept with the order line.
   select jsonb_agg(jsonb_build_object('id',a.id,'quantity',i.quantity,
           'name',coalesce((select t.name from public.store_product_translations t where t.product_id=a.id order by (t.locale=v_locale) desc,(t.locale='tr') desc limit 1),a.sku)) order by a.id),
          count(*) filter (where a.status<>'active' or a.kind<>'addon')
     into v_set_json, v_set_bad
     from public.store_product_set_items i join public.store_products a on a.id=i.addon_id where i.set_id=v_set.id;
   if v_set_json is null or v_set_bad>0 then raise exception 'Set unavailable' using errcode='22023'; end if;
   v_set_json:=jsonb_build_object('id',v_set.id,'items',v_set_json);
   v_price:=v_set.price_cents; v_sku:=v_product.sku||'-SET';
   v_name:=case when v_locale='en' then v_set.name_en else v_set.name_tr end;
   v_has_main:=true;
  else
   if v_config is not null and v_config <> 'null'::jsonb then raise exception 'Unexpected configuration' using errcode='22023'; end if;
   v_config:=null;
   select * into v_product from public.store_products where id=v_id and status='active' for share;
   if not found then raise exception 'Product unavailable' using errcode='22023'; end if;
   v_price:=v_product.price_cents; v_sku:=v_product.sku;
   select name into v_name from public.store_product_translations where product_id=v_id order by (locale=v_locale) desc,(locale='tr') desc limit 1;
   v_name:=coalesce(v_name,v_sku);
   if v_product.kind='addon' then v_has_addon:=true; else v_has_main:=true; end if;
  end if;
  v_total:=v_total+v_price::bigint*v_qty;
  if v_total>999999999 then raise exception 'Cart total too large' using errcode='22023'; end if;
  v_lines:=v_lines||jsonb_build_array(jsonb_build_object('id',case when v_id='custom' then null else v_id end,'sku',v_sku,'name',v_name,'price',v_price,'quantity',v_qty,
   'configuration',jsonb_build_object('box',v_config,'occasion',v_item->'occasion','message',coalesce(v_item->>'message',''))
    ||case when v_set_json is null then '{}'::jsonb else jsonb_build_object('set',v_set_json) end));
 end loop;
 -- Add-ons are only sold next to a main product.
 if v_has_addon and not v_has_main then raise exception 'Add-ons need a main product' using errcode='TR002'; end if;
 -- The pickup discount is the shop's setting at the time of the order.
 v_discount:=case when v_pickup then least(coalesce((select s.pickup_discount_cents from public.store_settings s where s.id),0),v_total)::integer else 0 end;
 v_code:=nullif(upper(btrim(coalesce(input->>'coupon',''))),'');
 if v_code is not null then
  -- Lock the coupon so two orders can't both take its last use.
  select * into v_coupon from public.store_coupons where code=v_code for update;
  v_coupon_eval:=store_private.evaluate_coupon(v_code,v_total,v_email);
  if (v_coupon_eval->>'ok') is distinct from 'true' then
   raise exception 'Coupon not accepted' using errcode='TR001', detail=coalesce(v_coupon_eval->>'reason','unknown');
  end if;
  v_discount:=v_discount+least((v_coupon_eval->>'discount')::integer,(v_total-v_discount)::integer);
 end if;
 if coalesce(input->>'expectedTotal','') !~ '^[0-9]{1,9}$' or (input->>'expectedTotal')::integer<>v_total-v_discount then
  raise exception 'Cart price changed' using errcode='22023';
 end if;
 insert into public.store_orders(user_id,idempotency_key,status,payment_status,subtotal_cents,discount_cents,delivery_address,email,is_test,checkout_fingerprint,fulfillment_method,coupon_code)
 values(v_user,v_key,case when v_live then 'pending_payment' else 'draft' end,'unpaid',v_total::integer,v_discount,v_address,v_email,not v_live,v_fingerprint,case when v_pickup then 'pickup' else 'delivery' end,v_code) returning * into v_order;
 insert into public.store_order_items(order_id,product_id,sku_snapshot,name_snapshot,unit_price_cents,quantity,configuration)
 select v_order.id,x->>'id',x->>'sku',x->>'name',(x->>'price')::integer,(x->>'quantity')::integer,x->'configuration' from jsonb_array_elements(v_lines) x;
 if v_code is not null then
  insert into public.store_coupon_redemptions(coupon_id,order_id,user_id,email) values(v_coupon.id,v_order.id,v_user,v_email);
 end if;
 insert into public.store_order_events(order_id,status,note,actor_id) values(v_order.id,v_order.status,case when v_live then 'Order received' else 'TEST: no payment or delivery scheduled' end,v_user);
 if not v_pickup and v_user is not null and input->>'saveAddress'='true' then
  -- Preserve past orders as immutable address snapshots; only save a deduplicated address book entry.
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  if not exists(select 1 from public.store_addresses where user_id=v_user and recipient=v_address->>'name' and phone=v_address->>'phone' and street=v_address->>'street' and city=v_address->>'city' and district=v_address->>'district' and neighborhood=v_address->>'neighborhood' and coalesce(building_no,'')=trim(coalesce(v_address->>'buildingNo','')) and coalesce(floor,'')=trim(coalesce(v_address->>'floor','')) and coalesce(apartment_no,'')=trim(coalesce(v_address->>'apartmentNo','')))
   and (select count(*) from public.store_addresses where user_id=v_user)<50 then
   insert into public.store_addresses(user_id,label,recipient,phone,street,city,district,neighborhood,building_no,floor,apartment_no)
   values(v_user,case when v_locale='tr' then 'Teslimat adresi' else 'Delivery address' end,v_address->>'name',v_address->>'phone',v_address->>'street',v_address->>'city',v_address->>'district',v_address->>'neighborhood',nullif(trim(v_address->>'buildingNo'),''),nullif(trim(v_address->>'floor'),''),nullif(trim(v_address->>'apartmentNo'),''));
  end if;
 end if;
 return jsonb_build_object('reference',(case when v_order.is_test then 'TEST-' else '#' end)||v_order.number,'total',v_order.total_cents,'trackingCode',v_order.tracking_code);
end;
$$;

-- Only the validated checkout wrapper may call the inner writer.
revoke all on function store_private.create_test_order(jsonb) from public, anon, authenticated;

create or replace function store_private.create_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_method text := nullif(input->>'payment','');
 v_settings public.store_settings%rowtype;
 v_result jsonb; v_number bigint; v_order public.store_orders%rowtype;
 v_client text := store_private.client_key(); v_detail text;
 v_window text := nullif(btrim(coalesce(input->'address'->>'window','')),'');
 v_arrival text;
 v_now timestamp := now() at time zone 'Europe/Istanbul';
 v_delivery boolean := coalesce(input->>'fulfillment','delivery') = 'delivery';
 v_quote jsonb; v_fee integer := 0; v_lat double precision; v_lng double precision; v_inner jsonb;
begin
 if store_private.caller() = 'untrusted' then raise exception 'Orders are placed through the shop' using errcode='42501'; end if;
 if input is null or jsonb_typeof(input) <> 'object' then raise exception 'Invalid input' using errcode='22023'; end if;
 select * into v_settings from public.store_settings where id for share;
 if not found or v_settings.sales_live is distinct from (v_method is not null) then
  raise exception 'Checkout mode changed' using errcode='TR004';
 end if;
 if v_method not in ('transfer','cod')
  or (v_method = 'transfer' and not coalesce(v_settings.transfer_enabled,false))
  or (v_method = 'cod' and not coalesce(v_settings.cod_enabled,false)) then
  raise exception 'Payment method unavailable' using errcode='TR004';
 end if;
 if v_method = 'cod' and auth.uid() is null then
  raise exception 'Sign in to pay on delivery' using errcode='TR005';
 end if;
 -- Deliveries need one of the shop's windows; a same-day window closes before it starts.
 if v_delivery and jsonb_array_length(coalesce(v_settings.delivery_windows,'[]')) > 0 then
  if v_window is null or not exists (
    select 1 from jsonb_array_elements(v_settings.delivery_windows) e(x) where (e.x->>'start')||'-'||(e.x->>'end') = v_window)
   or coalesce(input->'address'->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or (input->'address'->>'date')::date + split_part(v_window,'-',1)::time
      - make_interval(mins => v_settings.delivery_cutoff_minutes) < v_now then
   raise exception 'Delivery window unavailable' using errcode='TR006';
  end if;
 -- Store pickup: no slot is booked; the shop messages the customer once the order is ready. Same-day pickup
 -- orders are taken until 18:00 (pickupLastOrder in src/lib/commerce/delivery-windows.ts). An optional, rough
 -- arrival time between 10:00 and 19:00 is kept with the order; anything else is dropped rather than refused.
 elsif not v_delivery then
  if coalesce(input->'address'->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or (input->'address'->>'date')::date < v_now::date
   or ((input->'address'->>'date')::date = v_now::date and v_now > v_now::date + time '18:00') then
   raise exception 'Pickup closed for today' using errcode='TR006';
  end if;
  v_window := null;
  v_arrival := nullif(btrim(coalesce(input->'address'->>'arrival','')),'');
  if v_arrival is not null and (v_arrival !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or v_arrival::time not between time '10:00' and time '19:00') then
   v_arrival := null;
  end if;
 else
  v_window := null;
 end if;
 -- Distance fee, once the shop's location is set.
 if v_delivery then
  if jsonb_typeof(input->'address'->'lat') = 'number' and jsonb_typeof(input->'address'->'lng') = 'number' then
   v_lat := (input->'address'->>'lat')::double precision; v_lng := (input->'address'->>'lng')::double precision;
  end if;
  v_quote := store_private.delivery_quote(v_lat, v_lng);
  if v_quote->>'status' = 'missing' then raise exception 'Delivery location required' using errcode='TR008'; end if;
  if v_quote->>'status' = 'tooFar' then raise exception 'Too far to deliver' using errcode='TR007', detail = v_quote->>'km'; end if;
  if v_quote->>'status' = 'ok' then v_fee := (v_quote->>'fee')::integer; else v_lat := null; v_lng := null; end if;
 end if;
 -- Include the method in the checkout fingerprint to prevent cross-method retries.
 v_inner := input;
 if v_fee > 0 then
  if coalesce(input->>'expectedTotal','') !~ '^[0-9]{1,9}$' or (input->>'expectedTotal')::integer < v_fee then
   raise exception 'Cart price changed' using errcode='22023';
  end if;
  v_inner := jsonb_set(v_inner, '{expectedTotal}', to_jsonb(((input->>'expectedTotal')::integer - v_fee)::text));
 end if;
 if v_client is not null then
  if nullif(btrim(coalesce(input->>'coupon','')),'') is not null and store_private.rate_count('coupon:'||v_client, interval '15 minutes') >= 10 then
   return jsonb_build_object('error','coupon','reason','rate_limited');
  end if;
  if store_private.rate_count('order:'||v_client, interval '1 hour') >= 10 then
   raise exception 'Too many orders; try again later' using errcode='PT429';
  end if;
 end if;
 begin
  v_result := store_private.create_test_order(v_inner);
 exception when sqlstate 'TR001' then
  get stacked diagnostics v_detail = pg_exception_detail;
  if v_client is not null and v_detail in ('unknown','expired') then perform store_private.rate_hit('coupon:'||v_client); end if;
  return jsonb_build_object('error','coupon','reason',coalesce(nullif(v_detail,''),'unknown'));
 end;
 v_number := nullif(regexp_replace(coalesce(v_result->>'reference',''),'[^0-9]','','g'),'')::bigint;
 -- The window is part of the address snapshot; a retried checkout keeps the first one.
 if v_window is not null then
  update public.store_orders set delivery_address = delivery_address || jsonb_build_object('window', v_window)
  where number = v_number and not (delivery_address ? 'window');
 end if;
 -- A pickup customer's rough arrival time, set once.
 if v_arrival is not null then
  update public.store_orders set delivery_address = delivery_address || jsonb_build_object('arrival', v_arrival)
  where number = v_number and not (delivery_address ? 'arrival');
 end if;
 -- The pin, the distance and the fee are set once, with the order.
 if v_lat is not null then
  update public.store_orders set delivery_cents = v_fee,
   delivery_address = delivery_address || jsonb_build_object('lat', round(v_lat::numeric, 6), 'lng', round(v_lng::numeric, 6), 'distanceKm', v_quote->'km')
  where number = v_number and not (delivery_address ? 'distanceKm');
 end if;
 -- A retried checkout returns the same order; its method is set once.
 update public.store_orders set
  payment_method = v_method,
  payment_due_at = case when v_method = 'transfer' then now() + make_interval(hours => v_settings.transfer_hours) end
 where number = v_number and payment_method is null and v_method is not null
 returning * into v_order;
 if not found then select * into v_order from public.store_orders where number = v_number; end if;
 if v_client is not null then perform store_private.rate_hit('order:'||v_client); end if;
 return v_result || jsonb_build_object('total', v_order.total_cents, 'deliveryFee', v_order.delivery_cents,
  'payment', v_order.payment_method, 'paymentDue', v_order.payment_due_at, 'window', v_window);
end $$;
revoke all on function store_private.create_order(jsonb) from public;
grant execute on function store_private.create_order(jsonb) to anon, authenticated;
