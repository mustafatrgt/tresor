-- Internal staff notes must not be exposed by the old customer events policy.
-- Customer tracking reads status from orders and the redacted tracking RPC.
drop policy if exists own_order_events on public.store_order_events;
alter policy authenticated_read on public.store_order_events
 using ((select store_private.has_role(array['owner','admin','operator'])));

-- Status-only operation. Payment state cannot be altered through this API.
create function store_private.change_order_status(p_order uuid,p_expected text,p_status text,p_note text default '') returns void
language plpgsql security definer set search_path='' as $$
declare
 v_order public.store_orders%rowtype;
 v_note text:=btrim(coalesce(p_note,''));
begin
 if auth.uid() is null or not store_private.has_role(array['owner','admin','operator']) then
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
  if not store_private.has_role(array['owner','admin']) then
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
   if v_order.payment_status<>'paid' then raise exception 'Verified payment required' using errcode='22023'; end if;
  end if;
 end if;
 update public.store_orders set status=p_status where id=p_order;
 insert into public.store_order_events(order_id,status,note,actor_id)
 values(p_order,p_status,nullif(v_note,''),auth.uid());
end;
$$;
revoke all on function store_private.change_order_status(uuid,text,text,text) from public,anon,authenticated;
grant execute on function store_private.change_order_status(uuid,text,text,text) to authenticated;
create function public.store_change_order_status(p_order uuid,p_expected text,p_status text,p_note text default '') returns void
language sql security invoker set search_path='' as $$ select store_private.change_order_status(p_order,p_expected,p_status,p_note) $$;
revoke all on function public.store_change_order_status(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.store_change_order_status(uuid,text,text,text) to authenticated;
