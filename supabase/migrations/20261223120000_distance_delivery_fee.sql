-- Delivery fee by straight-line (kuş uçuşu) distance from the shop.
-- Free up to `delivery_free_km`; after that `delivery_per_km_cents` for every started kilometre; no delivery past
-- `delivery_max_km` (null = no limit). Until the shop's location is saved, deliveries stay free and no pin is asked,
-- so this migration changes nothing for checkout before the panel sets a location.
-- The customer's pin travels in the address as `lat`/`lng`; the fee is worked out here, never taken from the browser.
-- Same formula as src/lib/delivery-fee.ts: haversine on a 6371.0088 km sphere, rounded to 10 m, then ceil.

alter table public.store_settings
 add column store_lat double precision check (store_lat between -90 and 90),
 add column store_lng double precision check (store_lng between -180 and 180),
 add column delivery_free_km numeric(5,2) not null default 7 check (delivery_free_km between 0 and 200),
 add column delivery_per_km_cents integer not null default 10000 check (delivery_per_km_cents between 0 and 100000 and delivery_per_km_cents % 100 = 0),
 add column delivery_max_km numeric(5,2) check (delivery_max_km is null or delivery_max_km between 0.5 and 200),
 add constraint store_settings_store_location_pair check ((store_lat is null) = (store_lng is null)),
 add constraint store_settings_delivery_max_after_free check (delivery_max_km is null or delivery_max_km >= delivery_free_km);

alter table public.store_settings alter column delivery_max_km set default 20;
update public.store_settings set delivery_max_km = 20 where id and delivery_max_km is null;

-- Distance in km, rounded to 10 m.
create function store_private.distance_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns numeric language sql immutable set search_path='' as $$
 select round((2 * 6371.0088 * asin(least(1, sqrt(
   power(sin(radians(lat2 - lat1) / 2), 2)
   + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))))::numeric, 2);
$$;
revoke all on function store_private.distance_km(double precision,double precision,double precision,double precision) from public;

-- {status:'unconfigured'} | {status:'ok', km, fee} | {status:'tooFar', km} | {status:'missing'}
create function store_private.delivery_quote(p_lat double precision, p_lng double precision)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare s public.store_settings%rowtype; v_km numeric;
begin
 select * into s from public.store_settings where id;
 if s.store_lat is null or s.store_lng is null then return jsonb_build_object('status','unconfigured'); end if;
 if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
  return jsonb_build_object('status','missing');
 end if;
 v_km := store_private.distance_km(s.store_lat, s.store_lng, p_lat, p_lng);
 if s.delivery_max_km is not null and v_km > s.delivery_max_km then return jsonb_build_object('status','tooFar','km',v_km); end if;
 return jsonb_build_object('status','ok','km',v_km,
  'fee',(greatest(0, ceil(v_km - s.delivery_free_km))::integer * s.delivery_per_km_cents));
end $$;
revoke all on function store_private.delivery_quote(double precision,double precision) from public;

-- Staff who manage delivery set the shop location and the distance pricing.
create function public.store_delivery_pricing_save(p_lat double precision, p_lng double precision, p_free_km numeric, p_per_km_cents integer, p_max_km numeric)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('delivery.manage') then raise exception 'Permission required' using errcode='42501'; end if;
 if (p_lat is null) <> (p_lng is null) or p_lat not between -90 and 90 or p_lng not between -180 and 180
  or p_free_km is null or p_free_km not between 0 and 200
  or p_per_km_cents is null or p_per_km_cents not between 0 and 100000 or p_per_km_cents % 100 <> 0
  or (p_max_km is not null and (p_max_km not between 0.5 and 200 or p_max_km < p_free_km)) then
  raise exception 'Invalid delivery pricing' using errcode='22023';
 end if;
 update public.store_settings set store_lat = p_lat, store_lng = p_lng, delivery_free_km = p_free_km,
  delivery_per_km_cents = p_per_km_cents, delivery_max_km = p_max_km, updated_at = now(), updated_by = auth.uid() where id;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_settings','delivery_pricing','UPDATE');
end $$;
revoke all on function public.store_delivery_pricing_save(double precision,double precision,numeric,integer,numeric) from public, anon;
grant execute on function public.store_delivery_pricing_save(double precision,double precision,numeric,integer,numeric) to authenticated;

-- Orders: as in 20261215120000_delivery_windows.sql, plus the distance fee (TR007 = too far, TR008 = no pin).
-- The inner function checks the bag against `expectedTotal` without the fee, so the fee is taken off before the call
-- and written to the order afterwards, together with the pin and the distance in the address snapshot.
create or replace function store_private.create_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_method text := nullif(input->>'payment','');
 v_settings public.store_settings%rowtype;
 v_result jsonb; v_number bigint; v_order public.store_orders%rowtype;
 v_client text := store_private.client_key(); v_detail text;
 v_window text := nullif(btrim(coalesce(input->'address'->>'window','')),'');
 v_now timestamp := now() at time zone 'Europe/Istanbul';
 v_delivery boolean := coalesce(input->>'fulfillment','delivery') = 'delivery';
 v_quote jsonb; v_fee integer := 0; v_lat double precision; v_lng double precision; v_inner jsonb;
begin
 if store_private.caller() = 'untrusted' then raise exception 'Orders are placed through the shop' using errcode='42501'; end if;
 if input is null or jsonb_typeof(input) <> 'object' then raise exception 'Invalid input' using errcode='22023'; end if;
 select * into v_settings from public.store_settings where id;
 if v_method is null then
  if coalesce(v_settings.transfer_enabled,false) or coalesce(v_settings.cod_enabled,false) then
   raise exception 'Payment method required' using errcode='TR004';
  end if;
 elsif v_method not in ('transfer','cod')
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
 v_inner := input - 'payment';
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
