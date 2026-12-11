-- Payment methods and VAT.
-- * Owners choose which payment methods the shop offers (bank transfer, card on delivery; online card payments wait
--   for the virtual POS) and set the store VAT rate. A product may carry its own rate.
-- * Checkout records the chosen method. Bank transfers get a payment deadline; staff with orders.cancel confirm the
--   money arrived. Card-on-delivery orders may be prepared and sent unpaid, but are only delivered once paid.
-- * Orders keep the VAT rate of every line as it was when ordered.
-- Prices stay VAT-inclusive, as shown to shoppers.

-- 1. Settings --------------------------------------------------------------------------------------------------------
alter table public.store_settings
 add column vat_rate smallint not null default 20 check (vat_rate between 0 and 100),
 add column transfer_enabled boolean not null default false,
 add column transfer_accounts jsonb not null default '[]' check (jsonb_typeof(transfer_accounts) = 'array' and jsonb_array_length(transfer_accounts) <= 5),
 add column transfer_hours smallint not null default 24 check (transfer_hours between 1 and 168),
 add column transfer_note_tr text not null default '' check (char_length(transfer_note_tr) <= 500),
 add column transfer_note_en text not null default '' check (char_length(transfer_note_en) <= 500),
 add column cod_enabled boolean not null default false,
 add column cod_note_tr text not null default '' check (char_length(cod_note_tr) <= 300),
 add column cod_note_en text not null default '' check (char_length(cod_note_en) <= 300),
 -- Bank transfer needs somewhere to send the money.
 add constraint store_settings_transfer_accounts check (not transfer_enabled or jsonb_array_length(transfer_accounts) >= 1);

create function store_private.valid_iban(p text) returns boolean
language plpgsql immutable set search_path='' as $$
declare
 v text := upper(regexp_replace(coalesce(p,''),'\s','','g'));
 v_moved text; v_digits text := ''; v_char text; v_rest integer := 0; i integer;
begin
 if v !~ '^TR[0-9]{24}$' then return false; end if;
 v_moved := substr(v,5) || substr(v,1,4);
 foreach v_char in array regexp_split_to_array(v_moved,'') loop
  v_digits := v_digits || case when v_char ~ '[A-Z]' then (ascii(v_char)-55)::text else v_char end;
 end loop;
 for i in 1..char_length(v_digits) loop
  v_rest := (v_rest*10 + substr(v_digits,i,1)::integer) % 97;
 end loop;
 return v_rest = 1;
end $$;
revoke all on function store_private.valid_iban(text) from public;

create function public.store_payment_settings_save(p jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare
 v_accounts jsonb := '[]'; v_account jsonb; v_iban text; k text;
begin
 if not store_private.is_owner() then raise exception 'Owner required' using errcode='42501'; end if;
 if p is null or jsonb_typeof(p) <> 'object'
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

-- 2. VAT per product and per order line ------------------------------------------------------------------------------
-- Null follows the store rate.
alter table public.store_products add column vat_rate smallint check (vat_rate between 0 and 100);
alter table public.store_order_items add column vat_rate smallint check (vat_rate between 0 and 100);

create function store_private.order_item_vat() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 new.vat_rate := coalesce(
  (select p.vat_rate from public.store_products p where p.id = new.product_id),
  (select s.vat_rate from public.store_settings s where s.id),
  20);
 return new;
end $$;
revoke all on function store_private.order_item_vat() from public;
create trigger store_order_item_vat before insert on public.store_order_items
 for each row execute function store_private.order_item_vat();

-- 3. Payment method on orders ----------------------------------------------------------------------------------------
alter table public.store_orders
 add column payment_method text check (payment_method in ('card','transfer','cod')),
 add column payment_due_at timestamptz,
 add column paid_at timestamptz,
 add column paid_by uuid references auth.users(id) on delete set null;
-- Card-on-delivery orders are prepared and sent before the money is taken; they still cannot be delivered unpaid.
alter table public.store_orders drop constraint store_orders_check1;
alter table public.store_orders add constraint store_orders_paid_before_fulfilment check (
 status not in ('confirmed','preparing','out_for_delivery','delivered')
 or payment_status in ('paid','partially_refunded')
 or (payment_method = 'cod' and status <> 'delivered'));
create index store_orders_payment_due on public.store_orders(payment_due_at) where payment_status = 'unpaid' and payment_method = 'transfer';

-- Checkout: the shopper picks one of the methods the shop offers. While no method is switched on the shop is still in
-- its test setup and orders are recorded without one.
create function store_private.create_order(input jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 v_method text := nullif(input->>'payment','');
 v_settings public.store_settings%rowtype;
 v_result jsonb; v_number bigint; v_order public.store_orders%rowtype;
begin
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
 v_result := store_private.create_test_order(input - 'payment');
 v_number := nullif(regexp_replace(coalesce(v_result->>'reference',''),'[^0-9]','','g'),'')::bigint;
 -- A retried checkout returns the same order; its method is set once.
 update public.store_orders set
  payment_method = v_method,
  payment_due_at = case when v_method = 'transfer' then now() + make_interval(hours => v_settings.transfer_hours) end
 where number = v_number and payment_method is null and v_method is not null
 returning * into v_order;
 if not found then select * into v_order from public.store_orders where number = v_number; end if;
 return v_result || jsonb_build_object('payment', v_order.payment_method, 'paymentDue', v_order.payment_due_at);
end $$;
revoke all on function store_private.create_order(jsonb) from public;
grant execute on function store_private.create_order(jsonb) to anon, authenticated;
create or replace function public.store_create_test_order(input jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select store_private.create_order(input); $$;

-- Staff confirm that a transfer arrived or that the card was charged at the door.
create function public.store_mark_order_paid(p_order uuid, p_note text default '') returns void
language plpgsql security definer set search_path='' as $$
declare
 v_order public.store_orders%rowtype; v_note text := btrim(coalesce(p_note,''));
begin
 if auth.uid() is null or not store_private.can('orders.cancel') then raise exception 'Manager required' using errcode='42501'; end if;
 if char_length(v_note) > 500 then raise exception 'Invalid input' using errcode='22023'; end if;
 select * into v_order from public.store_orders where id = p_order for update;
 if not found then raise exception 'Order unavailable' using errcode='P0002'; end if;
 if coalesce(v_order.payment_method,'') not in ('transfer','cod') or v_order.payment_status <> 'unpaid' or v_order.status = 'cancelled' then
  raise exception 'Payment cannot be confirmed' using errcode='22023';
 end if;
 update public.store_orders set payment_status = 'paid', paid_at = now(), paid_by = auth.uid() where id = p_order;
 insert into public.store_order_events(order_id,status,note,actor_id)
 values(p_order, v_order.status, 'payment:' || v_order.payment_method || case when v_note <> '' then ' — ' || v_note else '' end, auth.uid());
end $$;
revoke all on function public.store_mark_order_paid(uuid,text) from public, anon;
grant execute on function public.store_mark_order_paid(uuid,text) to authenticated;

-- 4. Status changes: card-on-delivery orders may move through fulfilment unpaid, but not be marked delivered. --------
create or replace function store_private.change_order_status(p_order uuid, p_expected text, p_status text, p_note text default '')
returns void language plpgsql security definer set search_path='' as $$
declare
 v_order public.store_orders%rowtype;
 v_note text:=btrim(coalesce(p_note,''));
begin
 if auth.uid() is null or not store_private.can('orders.manage') then
  raise exception 'Staff required' using errcode='42501';
 end if;
 if p_status is null or p_status not in ('pending_payment','confirmed','preparing','out_for_delivery','delivered','cancelled') or char_length(v_note)>500 then
  raise exception 'Invalid transition input' using errcode='22023';
 end if;
 select * into v_order from public.store_orders where id=p_order for update;
 if not found then raise exception 'Order unavailable' using errcode='P0002'; end if;
 if p_expected is distinct from v_order.status then
  raise exception 'Order changed; refresh' using errcode='40001';
 end if;
 if p_status=v_order.status then return; end if;
 if v_order.status in ('cancelled','delivered') then
  raise exception 'Terminal order' using errcode='22023';
 end if;
 if p_status='cancelled' then
  if not store_private.can('orders.cancel') then
   raise exception 'Manager required for cancellation' using errcode='42501';
  end if;
  if char_length(v_note)<5 then raise exception 'Cancellation reason required' using errcode='22023'; end if;
 else
  if not (
   (v_order.status='draft' and p_status='pending_payment' and v_order.payment_status='unpaid') or
   (v_order.status in ('draft','pending_payment') and p_status='confirmed') or
   (v_order.status='confirmed' and p_status='preparing') or
   (v_order.status='preparing' and p_status=case when v_order.fulfillment_method='pickup' then 'delivered' else 'out_for_delivery' end) or
   (v_order.status='out_for_delivery' and v_order.fulfillment_method='delivery' and p_status='delivered')
  ) then raise exception 'Transition not allowed' using errcode='22023'; end if;
  if p_status in ('confirmed','preparing','out_for_delivery','delivered') then
   if v_order.is_test then raise exception 'Test order cannot enter fulfilment' using errcode='22023'; end if;
   if v_order.payment_status<>'paid' and not (v_order.payment_method='cod' and p_status<>'delivered') then
    raise exception 'Verified payment required' using errcode='22023';
   end if;
  end if;
 end if;
 update public.store_orders set status=p_status where id=p_order;
 insert into public.store_order_events(order_id,status,note,actor_id)
 values(p_order,p_status,nullif(v_note,''),auth.uid());
end;
$$;
