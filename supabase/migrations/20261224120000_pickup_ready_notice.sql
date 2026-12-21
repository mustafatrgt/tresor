-- Store pickup: orders are handed over between 10:00 and 19:00 and the shop messages the customer on WhatsApp once
-- an order is ready, so no time slot is booked. Same-day pickup orders are taken until 18:00 (TR006 after that), and
-- a customer's optional, rough arrival time is kept in the address snapshot as `arrival`.
-- As in 20261223120000_distance_delivery_fee.sql otherwise.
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
