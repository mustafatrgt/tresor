-- Security hardening: owner bootstrap, checkout input sanitisation and abuse limit,
-- erasable Auth users, least-privilege staff reads, consent integrity, function
-- default privileges and draft-product leakage.

-- 1. Owner bootstrap only on a real confirmation transition (unconfirmed -> confirmed).
-- Accounts that are confirmed at INSERT time (auto-confirm, OAuth/SSO) can never claim it.
create or replace function store_private.claim_initial_owner() returns trigger
language plpgsql security definer set search_path='' as $$
declare target_email text;
begin
 if tg_op<>'UPDATE' or old.email_confirmed_at is not null or new.email_confirmed_at is null then return new; end if;
 if exists(select 1 from public.store_staff where role='owner') then return new; end if;
 -- Trigger is driven by trusted Auth writes, never user_metadata or a public RPC.
 select email into target_email from store_private.owner_bootstrap where singleton and claimed_at is null for update;
 if target_email is not null and lower(new.email)=lower(target_email) then
  insert into public.store_staff(user_id,role) values(new.id,'owner') on conflict(user_id) do nothing;
  update store_private.owner_bootstrap set claimed_user_id=new.id,claimed_at=now() where singleton and claimed_at is null;
 end if;
 return new;
end $$;
revoke all on function store_private.claim_initial_owner() from public,anon,authenticated;
drop trigger if exists store_claim_initial_owner on auth.users;
create trigger store_claim_initial_owner after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function store_private.claim_initial_owner();

-- 2. Checkout stores only allow-listed, normalised fields and limits orders per email.
create index if not exists store_orders_email_created on public.store_orders(email,created_at desc);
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
  v_id:=v_item->>'productId'; v_config:=v_item->'config';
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
  else
   if v_config is not null and v_config <> 'null'::jsonb then raise exception 'Unexpected configuration' using errcode='22023'; end if;
   v_config:=null;
   select * into v_product from public.store_products where id=v_id and status='active' for share;
   if not found then raise exception 'Product unavailable' using errcode='22023'; end if;
   v_price:=v_product.price_cents; v_sku:=v_product.sku;
   select name into v_name from public.store_product_translations where product_id=v_id order by (locale=v_locale) desc,(locale='tr') desc limit 1;
   v_name:=coalesce(v_name,v_sku);
  end if;
  v_total:=v_total+v_price::bigint*v_qty;
  if v_total>999999999 then raise exception 'Cart total too large' using errcode='22023'; end if;
  v_lines:=v_lines||jsonb_build_array(jsonb_build_object('id',case when v_id='custom' then null else v_id end,'sku',v_sku,'name',v_name,'price',v_price,'quantity',v_qty,'configuration',jsonb_build_object('box',v_config,'occasion',v_item->'occasion','message',coalesce(v_item->>'message',''))));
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
revoke all on function store_private.create_test_order(jsonb) from public;
grant execute on function store_private.create_test_order(jsonb) to anon,authenticated;

-- 3. Deleting an Auth user (KVKK erasure) must not be blocked by history rows.
-- Orders, events, audit, stock and coupon history are kept with the actor/owner nulled.
do $$
declare r record; c record; v_rel regclass; v_att smallint; v_notnull boolean;
begin
 for r in select * from (values
  ('public.store_orders','user_id'),('public.store_order_events','actor_id'),('public.store_audit_log','actor_id'),
  ('public.store_stock_movements','actor_id'),('public.store_coupon_redemptions','user_id'),
  ('store_private.owner_bootstrap','claimed_user_id')) v(tbl,col)
 loop
  v_rel:=r.tbl::regclass;
  select attnum,attnotnull into v_att,v_notnull from pg_attribute where attrelid=v_rel and attname=r.col and not attisdropped;
  if v_att is null then raise exception 'Column %.% missing',r.tbl,r.col; end if;
  if v_notnull then raise exception 'Column %.% must be nullable for ON DELETE SET NULL',r.tbl,r.col; end if;
  for c in select conname from pg_constraint where contype='f' and conrelid=v_rel and confrelid='auth.users'::regclass and conkey=array[v_att] loop
   execute format('alter table %s drop constraint %I',v_rel,c.conname);
  end loop;
  execute format('alter table %s add constraint %I foreign key (%I) references auth.users(id) on delete set null',
   v_rel,(select relname from pg_class where oid=v_rel)||'_'||r.col||'_fkey',r.col);
 end loop;
end $$;

-- 4. Customer PII, coupons and audit are manager-only; operators keep order access.
drop policy if exists authenticated_read on public.store_profiles;
drop policy if exists staff_read on public.store_profiles;
create policy authenticated_read on public.store_profiles for select to authenticated
 using ((select store_private.has_role(array['owner','admin'])) or user_id=(select auth.uid()));
drop policy if exists authenticated_read on public.store_addresses;
drop policy if exists staff_read on public.store_addresses;
create policy authenticated_read on public.store_addresses for select to authenticated
 using ((select store_private.has_role(array['owner','admin'])) or user_id=(select auth.uid()));
drop policy if exists authenticated_read on public.store_favorites;
drop policy if exists staff_read on public.store_favorites;
create policy authenticated_read on public.store_favorites for select to authenticated
 using ((select store_private.has_role(array['owner','admin'])) or user_id=(select auth.uid()));
drop policy if exists authenticated_read on public.store_coupons;
drop policy if exists staff_read on public.store_coupons;
create policy authenticated_read on public.store_coupons for select to authenticated
 using ((select store_private.has_role(array['owner','admin'])));
drop policy if exists authenticated_read on public.store_audit_log;
drop policy if exists staff_read on public.store_audit_log;
create policy authenticated_read on public.store_audit_log for select to authenticated
 using ((select store_private.has_role(array['owner','admin'])));

-- 5. Marketing consent timestamp is not client-writable (column privileges; RLS still applies).
revoke insert,update on public.store_profiles from anon,authenticated;
grant insert(user_id,full_name,phone,locale),update(full_name,phone,locale) on public.store_profiles to authenticated;

-- 6. Functions created later by the migration role are not executable by PUBLIC unless granted.
-- A per-schema "in schema store_private ... revoke ... from public" is a no-op in PostgreSQL,
-- because EXECUTE-to-PUBLIC is a built-in global default that per-schema entries cannot remove.
-- Public-schema API functions are still granted to anon/authenticated by Supabase's own
-- per-schema default privileges; every existing function already has explicit grants.
alter default privileges for role postgres revoke execute on functions from public;

-- 7. Draft/archived products do not expose reviews, accept reviews or favourites.
create or replace function store_private.product_reviews(p_product text) returns jsonb
language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from public.store_products where id=p_product and status='active') then jsonb_build_object(
 'count',(select count(*) from store_private.store_reviews where product_id=p_product),
 'average',(select round(avg(rating),1) from store_private.store_reviews where product_id=p_product),
 'eligible',store_private.review_purchase(p_product),
 'reviewed',exists(select 1 from store_private.store_reviews where product_id=p_product and user_id=auth.uid()),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'rating',r.rating,'body',r.body,'createdAt',r.created_at) order by r.created_at desc) from (select * from store_private.store_reviews where product_id=p_product order by created_at desc,id limit 50) r),'[]'::jsonb))
 else jsonb_build_object('count',0,'average',null,'eligible',false,'reviewed',false,'reviews','[]'::jsonb) end
$$;
create or replace function store_private.submit_review(p_product text,p_rating integer,p_body text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not store_private.review_purchase(p_product) then
 raise exception 'Verified purchase required' using errcode='42501'; end if;
 if not exists(select 1 from public.store_products where id=p_product and status='active') then
 raise exception 'Product unavailable' using errcode='22023'; end if;
 insert into store_private.store_reviews(product_id,user_id,rating,body) values(p_product,auth.uid(),p_rating,btrim(p_body));
end
$$;
revoke all on function store_private.product_reviews(text),store_private.submit_review(text,integer,text) from public,anon,authenticated;
grant execute on function store_private.product_reviews(text) to anon,authenticated;
grant execute on function store_private.submit_review(text,integer,text) to authenticated;
-- Same error for missing and draft products, so favourites cannot probe unpublished IDs.
alter policy own_rows_insert on public.store_favorites
 with check (user_id=(select auth.uid()) and exists(select 1 from public.store_products p where p.id=product_id and p.status='active'));
alter policy own_rows_update on public.store_favorites
 using (user_id=(select auth.uid()))
 with check (user_id=(select auth.uid()) and exists(select 1 from public.store_products p where p.id=product_id and p.status='active'));
