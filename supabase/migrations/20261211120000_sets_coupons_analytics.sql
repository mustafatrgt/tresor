-- Add-ons, sets, coupons at checkout and privacy-friendly analytics for the admin dashboard.

-- 1. Add-ons ------------------------------------------------------------------------------------
-- An add-on (plush toy, balloon, candle…) is sold only next to a main product: it never appears in
-- listings on its own, and an order made of add-ons alone is refused (see create_test_order below).
alter table public.store_products drop constraint if exists store_products_kind_check;
alter table public.store_products add constraint store_products_kind_check check (kind in ('gift','standard','addon'));

create or replace function public.store_create_product(input jsonb) returns text
language plpgsql security invoker set search_path='' as $$
declare product_id text; tr jsonb; en jsonb; category text; media jsonb; idx integer=0;
begin
 if not store_private.has_role(array['owner','admin']) then raise exception 'Staff permission required' using errcode='42501'; end if;
 product_id=input->>'id'; tr=input->'tr'; en=input->'en';
 if product_id !~ '^p_[a-f0-9]{32}$' or char_length(trim(tr->>'name')) not between 1 and 160 or char_length(trim(en->>'name')) not between 1 and 160 then raise exception 'Invalid product'; end if;
 if input->>'status' not in ('draft','active') or input->>'kind' not in ('gift','standard','addon') then raise exception 'Invalid product type or status'; end if;
 insert into public.store_products(id,slug,sku,kind,status,price_cents,presentation)
 values(product_id,input->>'slug',input->>'sku',input->>'kind',input->>'status',(input->>'price_cents')::integer,input->'presentation');
 insert into public.store_product_translations(product_id,locale,name,summary,description,details)
 values(product_id,'tr',tr->>'name',coalesce(tr->>'summary',''),coalesce(tr->>'description',''),coalesce(tr->'details','{}')),
       (product_id,'en',en->>'name',coalesce(en->>'summary',''),coalesce(en->>'description',''),coalesce(en->'details','{}'));
 insert into public.store_variants(product_id,sku) values(product_id,(input->>'sku')||'-default');
 for category in select jsonb_array_elements_text(coalesce(input->'categories','[]')) loop
  insert into public.store_product_categories(product_id,category_id) values(product_id,category);
 end loop;
 for media in select * from jsonb_array_elements(coalesce(input->'media','[]')) loop
  insert into public.store_product_media(product_id,path,position,width,height,alt)
  values(product_id,media->>'path',idx,(media->>'width')::integer,(media->>'height')::integer,jsonb_build_object('tr',tr->>'name','en',en->>'name'));
  idx=idx+1;
 end loop;
 return product_id;
end $$;
revoke all on function public.store_create_product(jsonb) from public,anon;
grant execute on function public.store_create_product(jsonb) to authenticated;

-- 2. Sets ---------------------------------------------------------------------------------------
-- A set is a main product sold together with add-ons for one lower price, e.g. "Dolce + plush +
-- balloon + candle". The price customers would pay for the parts separately is never stored: it
-- is always worked out from the live prices, so the saving shown can't go stale.
create table public.store_product_sets (
 id uuid primary key default gen_random_uuid(),
 product_id text not null references public.store_products(id) on delete cascade,
 name_tr text not null check (char_length(btrim(name_tr)) between 2 and 160),
 name_en text not null check (char_length(btrim(name_en)) between 2 and 160),
 price_cents integer not null check (price_cents between 1 and 999999999),
 active boolean not null default false,
 -- Featured sets are also shown on the home page, not only on their product page.
 featured boolean not null default true,
 position integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index store_product_sets_product on public.store_product_sets(product_id);
create table public.store_product_set_items (
 set_id uuid not null references public.store_product_sets(id) on delete cascade,
 addon_id text not null references public.store_products(id) on delete restrict,
 quantity integer not null default 1 check (quantity between 1 and 10),
 primary key (set_id, addon_id)
);
create index store_product_set_items_addon on public.store_product_set_items(addon_id);

alter table public.store_product_sets enable row level security;
alter table public.store_product_set_items enable row level security;
grant select on public.store_product_sets, public.store_product_set_items to anon, authenticated;
grant insert, update, delete on public.store_product_sets, public.store_product_set_items to authenticated;
create policy staff_read on public.store_product_sets for select to authenticated using ((select store_private.has_role(array['owner','admin','operator'])));
create policy staff_read on public.store_product_set_items for select to authenticated using ((select store_private.has_role(array['owner','admin','operator'])));
create policy admin_write on public.store_product_sets for all to authenticated using ((select store_private.has_role(array['owner','admin']))) with check ((select store_private.has_role(array['owner','admin'])));
create policy admin_write on public.store_product_set_items for all to authenticated using ((select store_private.has_role(array['owner','admin']))) with check ((select store_private.has_role(array['owner','admin'])));
create policy sets_public on public.store_product_sets for select to anon, authenticated
 using (active and exists (select 1 from public.store_products p where p.id = product_id and p.status = 'active'));
create policy set_items_public on public.store_product_set_items for select to anon, authenticated
 using (exists (select 1 from public.store_product_sets s join public.store_products p on p.id = s.product_id
                where s.id = set_id and s.active and p.status = 'active'));
create trigger set_audit after insert or update or delete on public.store_product_sets for each row execute function store_private.audit_change();

-- 3. Coupons ------------------------------------------------------------------------------------
-- `value` is in kuruş for fixed coupons and a whole percentage for percent coupons.
alter table public.store_coupons
 add column if not exists note text check (char_length(note) <= 200),
 add column if not exists once_per_customer boolean not null default false,
 add column if not exists created_at timestamptz not null default now();
alter table public.store_coupons add constraint store_coupons_code_format check (code ~ '^[A-Z0-9_-]{3,32}$') not valid;
alter table public.store_coupon_redemptions add column if not exists email text;
alter table public.store_orders add column if not exists coupon_code text;
create index if not exists store_orders_created on public.store_orders(created_at desc);
create trigger coupon_audit after insert or update or delete on public.store_coupons for each row execute function store_private.audit_change();

-- Whether a code can be used on a cart with this subtotal, and how much it takes off.
-- Cancelled orders give their use back. `reason` tells the shopper why a code was refused.
create or replace function store_private.evaluate_coupon(p_code text, p_subtotal bigint, p_email text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare c public.store_coupons%rowtype; v_used integer; v_discount bigint;
begin
 select * into c from public.store_coupons where code = upper(btrim(coalesce(p_code,'')));
 if not found then return jsonb_build_object('ok',false,'reason','unknown'); end if;
 if not c.active then return jsonb_build_object('ok',false,'reason','inactive'); end if;
 if c.starts_at > now() then return jsonb_build_object('ok',false,'reason','not_started'); end if;
 if c.ends_at is not null and c.ends_at <= now() then return jsonb_build_object('ok',false,'reason','expired'); end if;
 if p_subtotal < c.minimum_cents then return jsonb_build_object('ok',false,'reason','minimum','minimum',c.minimum_cents); end if;
 if c.usage_limit is not null then
  select count(*) into v_used from public.store_coupon_redemptions r join public.store_orders o on o.id = r.order_id
   where r.coupon_id = c.id and o.status <> 'cancelled';
  if v_used >= c.usage_limit then return jsonb_build_object('ok',false,'reason','used_up'); end if;
 end if;
 if c.once_per_customer and nullif(btrim(p_email),'') is not null and exists (
  select 1 from public.store_coupon_redemptions r join public.store_orders o on o.id = r.order_id
  where r.coupon_id = c.id and o.status <> 'cancelled' and lower(o.email) = lower(btrim(p_email))) then
  return jsonb_build_object('ok',false,'reason','already_used');
 end if;
 v_discount := case when c.kind = 'percent' then floor(p_subtotal * c.value / 100.0) else c.value end;
 return jsonb_build_object('ok',true,'code',c.code,'kind',c.kind,'value',c.value,'minimum',c.minimum_cents,'discount',least(v_discount,p_subtotal));
end $$;
revoke all on function store_private.evaluate_coupon(text,bigint,text) from public;
grant execute on function store_private.evaluate_coupon(text,bigint,text) to anon, authenticated;

-- Preview for the bag and checkout. The order function checks the code again when the order is placed.
create or replace function public.store_check_coupon(p_code text, p_subtotal integer, p_email text default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select case when char_length(btrim(coalesce(p_code,''))) not between 3 and 32 or coalesce(p_subtotal,-1) not between 0 and 999999999
  then jsonb_build_object('ok',false,'reason','unknown')
  else store_private.evaluate_coupon(p_code, p_subtotal, p_email) end;
$$;
revoke all on function public.store_check_coupon(text,integer,text) from public;
grant execute on function public.store_check_coupon(text,integer,text) to anon, authenticated;

-- 4. Orders: sets, add-on rule and coupons --------------------------------------------------------
create or replace function store_private.create_test_order(input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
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
 v_discount:=case when v_pickup then least(10000,v_total)::integer else 0 end;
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
 values(v_user,v_key,'draft','unpaid',v_total::integer,v_discount,v_address,v_email,true,v_fingerprint,case when v_pickup then 'pickup' else 'delivery' end,v_code) returning * into v_order;
 insert into public.store_order_items(order_id,product_id,sku_snapshot,name_snapshot,unit_price_cents,quantity,configuration)
 select v_order.id,x->>'id',x->>'sku',x->>'name',(x->>'price')::integer,(x->>'quantity')::integer,x->'configuration' from jsonb_array_elements(v_lines) x;
 if v_code is not null then
  insert into public.store_coupon_redemptions(coupon_id,order_id,user_id,email) values(v_coupon.id,v_order.id,v_user,v_email);
 end if;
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
revoke all on function store_private.create_test_order(jsonb) from public;
grant execute on function store_private.create_test_order(jsonb) to anon,authenticated;

-- 5. Analytics ----------------------------------------------------------------------------------
-- No cookies and no personal data. A visitor is a hash of IP address + browser with a random salt
-- that changes every day; old salts are deleted, so a visitor can't be followed from one day to the
-- next, and the hash can't be turned back into an IP address. Raw IP addresses are never stored.
create table public.store_analytics_events (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 -- view: a page was opened (product_id is set on product pages); cart: added to bag; checkout: checkout opened.
 kind text not null check (kind in ('view','cart','checkout')),
 path text not null check (char_length(path) <= 300),
 product_id text references public.store_products(id) on delete set null,
 visitor text not null check (char_length(visitor) = 32),
 referrer text check (char_length(referrer) <= 120),
 device text check (device in ('mobile','tablet','desktop')),
 locale text check (locale in ('tr','en'))
);
create index store_analytics_events_created on public.store_analytics_events(created_at);
create index store_analytics_events_visitor on public.store_analytics_events(visitor, created_at);
create index store_analytics_events_product on public.store_analytics_events(product_id, created_at) where product_id is not null;
alter table public.store_analytics_events enable row level security;
revoke all on public.store_analytics_events from anon, authenticated;
grant select on public.store_analytics_events to authenticated;
create policy staff_read on public.store_analytics_events for select to authenticated using ((select store_private.has_role(array['owner','admin','operator'])));

create table store_private.analytics_salts (
 day date primary key,
 salt text not null default gen_random_uuid()::text
);
revoke all on store_private.analytics_salts from public, anon, authenticated;

create or replace function store_private.track(p_kind text, p_path text, p_product text, p_referrer text, p_device text, p_locale text, p_ip text, p_agent text)
returns void language plpgsql security definer set search_path='' as $$
declare v_day date := (now() at time zone 'Europe/Istanbul')::date; v_salt text; v_visitor text; v_product text;
begin
 if coalesce(p_kind,'') not in ('view','cart','checkout') or coalesce(p_path,'') !~ '^/' or char_length(p_path)>300 then return; end if;
 -- Crawlers and link previews are not visitors.
 if coalesce(p_agent,'') ~* '(bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor)' then return; end if;
 insert into store_private.analytics_salts(day) values(v_day) on conflict do nothing;
 select salt into v_salt from store_private.analytics_salts where day=v_day;
 v_visitor:=left(encode(sha256(convert_to(v_salt||'|'||coalesce(p_ip,'')||'|'||left(coalesce(p_agent,''),400),'UTF8')),'hex'),32);
 -- At most one event per second on average from one visitor: enough for real browsing, not for flooding.
 if (select count(*) from public.store_analytics_events where visitor=v_visitor and created_at>now()-interval '1 minute')>=60 then return; end if;
 select id into v_product from public.store_products where id=p_product;
 insert into public.store_analytics_events(kind,path,product_id,visitor,referrer,device,locale)
 values(p_kind,p_path,v_product,v_visitor,nullif(left(lower(btrim(coalesce(p_referrer,''))),120),''),
  case when p_device in ('mobile','tablet','desktop') then p_device end,case when p_locale in ('tr','en') then p_locale end);
 if random()<0.01 then
  delete from store_private.analytics_salts where day<v_day-1;
  delete from public.store_analytics_events where created_at<now()-interval '13 months';
 end if;
end $$;
revoke all on function store_private.track(text,text,text,text,text,text,text,text) from public;
grant execute on function store_private.track(text,text,text,text,text,text,text,text) to anon, authenticated;
create or replace function public.store_track(p_kind text, p_path text, p_product text, p_referrer text, p_device text, p_locale text, p_ip text, p_agent text)
returns void language sql security invoker set search_path='' as $$
 select store_private.track(p_kind,p_path,p_product,p_referrer,p_device,p_locale,p_ip,p_agent);
$$;
revoke all on function public.store_track(text,text,text,text,text,text,text,text) from public;
grant execute on function public.store_track(text,text,text,text,text,text,text,text) to anon, authenticated;

-- Everything the dashboard shows for a period, plus the period before it for comparison.
-- Days are counted in the store's time zone. Test orders are left out unless p_tests is true.
create or replace function store_private.admin_analytics(p_days integer, p_tests boolean, p_locale text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
 v_tz text := 'Europe/Istanbul';
 v_days integer := least(greatest(coalesce(p_days,30),1),365);
 v_to date := (now() at time zone 'Europe/Istanbul')::date;
 v_from date := v_to-(v_days-1);
 v_start timestamptz := ((v_from-v_days)::timestamp at time zone 'Europe/Istanbul');
 v_locale text := case when p_locale='en' then 'en' else 'tr' end;
 v_result jsonb;
begin
 if not store_private.has_role(array['owner','admin','operator']) then raise exception 'Staff permission required' using errcode='42501'; end if;
 with
 orders as (
  select o.id,o.total_cents,o.discount_cents,o.status,o.fulfillment_method,o.coupon_code,lower(o.email) email,o.created_at,
   (o.created_at at time zone v_tz)::date as day
  from public.store_orders o
  where o.created_at>=v_start and o.status<>'cancelled' and (coalesce(p_tests,false) or (not o.is_test and o.status<>'draft'))
 ),
 events as (
  select e.kind,e.visitor,e.product_id,e.path,e.referrer,e.device,e.locale,e.created_at,(e.created_at at time zone v_tz)::date as day
  from public.store_analytics_events e where e.created_at>=v_start
 ),
 cur_events as (select * from events where day>=v_from),
 cur_orders as (select * from orders where day>=v_from),
 ev_day as (
  select day,count(distinct visitor) visitors,count(*) filter (where kind='view') views,
   count(*) filter (where kind='view' and product_id is not null) product_views,count(*) filter (where kind='cart') carts
  from events group by day
 ),
 ord_day as (select day,count(*) orders,sum(total_cents) revenue from orders group by day),
 series as (
  select d::date as day,coalesce(e.visitors,0) visitors,coalesce(e.views,0) views,coalesce(e.product_views,0) product_views,
   coalesce(e.carts,0) carts,coalesce(o.orders,0) orders,coalesce(o.revenue,0) revenue
  from generate_series((v_from-v_days)::timestamp,v_to::timestamp,interval '1 day') d
  left join ev_day e on e.day=d::date left join ord_day o on o.day=d::date
 ),
 ev_tot as (
  select day>=v_from as cur,count(distinct (day,visitor)) visitors,count(*) filter (where kind='view') views,
   count(distinct (day,visitor)) filter (where kind='view' and product_id is not null) product_viewers,
   count(distinct (day,visitor)) filter (where kind='cart') cart_visitors,
   count(*) filter (where kind='cart') carts,
   count(distinct (day,visitor)) filter (where kind='checkout') checkout_visitors
  from events group by 1
 ),
 ord_tot as (
  select day>=v_from as cur,count(*) orders,coalesce(sum(total_cents),0) revenue,coalesce(sum(discount_cents),0) discounts,
   count(distinct email) customers
  from orders group by 1
 ),
 totals as (
  select c.cur,coalesce(e.visitors,0) visitors,coalesce(e.views,0) views,coalesce(e.product_viewers,0) product_viewers,
   coalesce(e.cart_visitors,0) cart_visitors,coalesce(e.carts,0) carts,coalesce(e.checkout_visitors,0) checkout_visitors,
   coalesce(o.orders,0) orders,coalesce(o.revenue,0) revenue,coalesce(o.discounts,0) discounts,coalesce(o.customers,0) customers
  from (values (true),(false)) c(cur) left join ev_tot e on e.cur=c.cur left join ord_tot o on o.cur=c.cur
 ),
 prod_views as (select product_id,count(*) views,count(distinct (day,visitor)) viewers from cur_events where kind='view' and product_id is not null group by 1),
 prod_carts as (select product_id,count(*) carts from cur_events where kind='cart' and product_id is not null group by 1),
 prod_sales as (
  select i.product_id,sum(i.quantity) units,sum(i.line_total_cents) revenue
  from public.store_order_items i join cur_orders o on o.id=i.order_id where i.product_id is not null group by 1
 ),
 products as (
  select p.id,p.kind,p.status,
   coalesce((select t.name from public.store_product_translations t where t.product_id=p.id order by (t.locale=v_locale) desc,(t.locale='tr') desc limit 1),p.sku) as name,
   (select m.path from public.store_product_media m where m.product_id=p.id order by m.position limit 1) as image,
   p.presentation->>'image' as fallback_image,
   coalesce(v.views,0) views,coalesce(v.viewers,0) viewers,coalesce(c.carts,0) carts,coalesce(s.units,0) units,coalesce(s.revenue,0) revenue
  from public.store_products p
  left join prod_views v on v.product_id=p.id left join prod_carts c on c.product_id=p.id left join prod_sales s on s.product_id=p.id
  where coalesce(v.views,0)+coalesce(c.carts,0)+coalesce(s.units,0)>0
 )
 select jsonb_build_object(
  'from',v_from,'to',v_to,'days',v_days,
  'series',(select coalesce(jsonb_agg(to_jsonb(s) order by s.day),'[]') from series s where s.day>=v_from),
  'previous_series',(select coalesce(jsonb_agg(to_jsonb(s) order by s.day),'[]') from series s where s.day<v_from),
  'current',(select to_jsonb(t)-'cur' from totals t where t.cur),
  'previous',(select to_jsonb(t)-'cur' from totals t where not t.cur),
  'products',(select coalesce(jsonb_agg(to_jsonb(p) order by p.views desc,p.units desc,p.carts desc),'[]') from (select * from products order by views desc,units desc,carts desc limit 12) p),
  'bestsellers',(select coalesce(jsonb_agg(to_jsonb(p) order by p.revenue desc,p.units desc),'[]') from (select * from products where units>0 order by revenue desc,units desc limit 8) p),
  'referrers',(select coalesce(jsonb_agg(jsonb_build_object('source',r.source,'visitors',r.visitors) order by r.visitors desc),'[]')
    from (select coalesce(referrer,'') source,count(distinct (day,visitor)) visitors from cur_events where kind='view' group by 1 order by 2 desc limit 8) r),
  'devices',(select coalesce(jsonb_agg(jsonb_build_object('device',d.device,'visitors',d.visitors) order by d.visitors desc),'[]')
    from (select coalesce(device,'desktop') device,count(distinct (day,visitor)) visitors from cur_events group by 1) d),
  'locales',(select coalesce(jsonb_agg(jsonb_build_object('locale',l.locale,'visitors',l.visitors) order by l.visitors desc),'[]')
    from (select coalesce(locale,'tr') locale,count(distinct (day,visitor)) visitors from cur_events group by 1) l),
  'pages',(select coalesce(jsonb_agg(jsonb_build_object('path',g.path,'views',g.views,'visitors',g.visitors) order by g.views desc),'[]')
    from (select path,count(*) views,count(distinct (day,visitor)) visitors from cur_events where kind='view' group by 1 order by 2 desc limit 10) g),
  'heatmap',(select coalesce(jsonb_agg(jsonb_build_array(h.dow,h.hr,h.views)),'[]')
    from (select extract(isodow from created_at at time zone v_tz)::int as dow,extract(hour from created_at at time zone v_tz)::int as hr,count(*) as views
          from cur_events where kind='view' group by 1,2) h),
  'statuses',(select coalesce(jsonb_agg(jsonb_build_object('status',s.status,'orders',s.orders)),'[]') from (select status,count(*) orders from cur_orders group by 1) s),
  'fulfillment',(select coalesce(jsonb_agg(jsonb_build_object('method',f.method,'orders',f.orders,'revenue',f.revenue)),'[]')
    from (select coalesce(fulfillment_method,'delivery') method,count(*) orders,sum(total_cents) revenue from cur_orders group by 1) f),
  'coupons',(select coalesce(jsonb_agg(jsonb_build_object('code',c.code,'orders',c.orders,'discount',c.discount) order by c.orders desc),'[]')
    from (select coupon_code code,count(*) orders,sum(discount_cents) discount from cur_orders where coupon_code is not null group by 1) c)
 ) into v_result;
 return v_result;
end $$;
revoke all on function store_private.admin_analytics(integer,boolean,text) from public;
grant execute on function store_private.admin_analytics(integer,boolean,text) to authenticated;
create or replace function public.store_admin_analytics(p_days integer, p_tests boolean default false, p_locale text default 'tr')
returns jsonb language sql stable security invoker set search_path='' as $$
 select store_private.admin_analytics(p_days,p_tests,p_locale);
$$;
revoke all on function public.store_admin_analytics(integer,boolean,text) from public, anon;
grant execute on function public.store_admin_analytics(integer,boolean,text) to authenticated;
