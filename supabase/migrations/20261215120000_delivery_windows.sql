-- Delivery time windows: the same windows every day (12:00–15:00 and 18:00–20:00 to start with), chosen at
-- checkout and stored on the order. Same-day windows close `delivery_cutoff_minutes` before they start.
-- Pickup orders are unaffected. With no windows saved, checkout asks for a date only, as before.

create function store_private.valid_delivery_windows(w jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(w) = 'array' and jsonb_array_length(w) <= 6
  and not exists (
   select 1 from jsonb_array_elements(w) e(x)
   where jsonb_typeof(e.x) <> 'object'
    or (select count(*) from jsonb_object_keys(e.x)) <> 2
    or coalesce(e.x->>'start','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or coalesce(e.x->>'end','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
    or (e.x->>'start') >= (e.x->>'end'))
  -- Sorted and not overlapping: each window starts at or after the previous one ends.
  and not exists (
   select 1 from jsonb_array_elements(w) with ordinality a(x, i)
   join jsonb_array_elements(w) with ordinality b(x, j) on b.j = a.i + 1
   where (b.x->>'start') < (a.x->>'end')), false);
$$;
revoke all on function store_private.valid_delivery_windows(jsonb) from public;
grant execute on function store_private.valid_delivery_windows(jsonb) to anon, authenticated, service_role;

alter table public.store_settings
 add column delivery_windows jsonb not null default '[{"start":"12:00","end":"15:00"},{"start":"18:00","end":"20:00"}]'::jsonb
  constraint store_settings_delivery_windows_valid check (store_private.valid_delivery_windows(delivery_windows)),
 add column delivery_cutoff_minutes smallint not null default 60 check (delivery_cutoff_minutes between 0 and 720);

-- Staff who manage delivery areas also set the hours.
create function public.store_delivery_hours_save(p_windows jsonb, p_cutoff integer) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not store_private.can('delivery.manage') then raise exception 'Permission required' using errcode='42501'; end if;
 if not store_private.valid_delivery_windows(p_windows) or p_cutoff is null or p_cutoff not between 0 and 720 then
  raise exception 'Invalid delivery hours' using errcode='22023';
 end if;
 update public.store_settings set delivery_windows = p_windows, delivery_cutoff_minutes = p_cutoff,
  updated_at = now(), updated_by = auth.uid() where id;
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),'store_settings','delivery_hours','UPDATE');
end $$;
revoke all on function public.store_delivery_hours_save(jsonb,integer) from public, anon;
grant execute on function public.store_delivery_hours_save(jsonb,integer) to authenticated;

-- Orders: as in 20261214120000_security_review_fixes.sql, plus the delivery window check (TR006).
create or replace function store_private.create_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_method text := nullif(input->>'payment','');
 v_settings public.store_settings%rowtype;
 v_result jsonb; v_number bigint; v_order public.store_orders%rowtype;
 v_client text := store_private.client_key(); v_detail text;
 v_window text := nullif(btrim(coalesce(input->'address'->>'window','')),'');
 v_now timestamp := now() at time zone 'Europe/Istanbul';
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
 if coalesce(input->>'fulfillment','delivery') = 'delivery' and jsonb_array_length(coalesce(v_settings.delivery_windows,'[]')) > 0 then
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
 if v_client is not null then
  if nullif(btrim(coalesce(input->>'coupon','')),'') is not null and store_private.rate_count('coupon:'||v_client, interval '15 minutes') >= 10 then
   return jsonb_build_object('error','coupon','reason','rate_limited');
  end if;
  if store_private.rate_count('order:'||v_client, interval '1 hour') >= 10 then
   raise exception 'Too many orders; try again later' using errcode='PT429';
  end if;
 end if;
 begin
  v_result := store_private.create_test_order(input - 'payment');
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
 -- A retried checkout returns the same order; its method is set once.
 update public.store_orders set
  payment_method = v_method,
  payment_due_at = case when v_method = 'transfer' then now() + make_interval(hours => v_settings.transfer_hours) end
 where number = v_number and payment_method is null and v_method is not null
 returning * into v_order;
 if not found then select * into v_order from public.store_orders where number = v_number; end if;
 if v_client is not null then perform store_private.rate_hit('order:'||v_client); end if;
 return v_result || jsonb_build_object('payment', v_order.payment_method, 'paymentDue', v_order.payment_due_at, 'window', v_window);
end $$;
revoke all on function store_private.create_order(jsonb) from public;
grant execute on function store_private.create_order(jsonb) to anon, authenticated;

-- Tracking shows the chosen window next to the date.
create or replace function store_private.track_order(p_reference text,p_code uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('reference',case when o.is_test then 'TEST-' else '#' end||o.number,
 'status',o.status,'paymentStatus',o.payment_status,'total',o.total_cents,
 'isTest',o.is_test,'method',o.fulfillment_method,'createdAt',o.created_at,
 'preferredDate',o.delivery_address->>'date','preferredWindow',o.delivery_address->>'window',
 'items',coalesce((select jsonb_agg(jsonb_build_object('name',i.name_snapshot,'quantity',i.quantity) order by i.id) from public.store_order_items i where i.order_id=o.id),'[]'::jsonb))
 from public.store_orders o where o.tracking_code=p_code
 and upper(btrim(p_reference))=(case when o.is_test then 'TEST-' else '#' end||o.number)
$$;
