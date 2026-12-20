-- Which special-day page an order came from (/ozel-gunler/<gun>), so the panel can show and filter special-day orders.
-- The value is the page's category id (e.g. 'sevgiliye-ozel'), the same id as in src/lib/collection-pages.ts.
-- Additive only: one nullable column, one index and one new function. Earlier orders stay empty.
alter table public.store_orders
  add column source_occasion text constraint store_orders_source_occasion_format check (source_occasion is null or source_occasion ~ '^[a-z0-9-]{2,40}$');

comment on column public.store_orders.source_occasion is 'Special-day page the bag was filled from (category id), or null.';

create index store_orders_source_occasion_idx on public.store_orders (source_occasion, created_at desc) where source_occasion is not null;

-- Called by the checkout action right after the order is created, with the reference and tracking code it just
-- received. Writes once, and only within ten minutes of the order: a second call, a wrong code or a late call changes
-- nothing and returns false. The app only sends ids of its own special-day pages.
create function public.store_record_order_source(p_reference text, p_code uuid, p_source text) returns boolean
language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if p_source is null or p_source !~ '^[a-z0-9-]{2,40}$' then return false; end if;
  update public.store_orders o set source_occasion=p_source
   where o.tracking_code=p_code
     and upper(btrim(p_reference))=(case when o.is_test then 'TEST-' else '#' end||o.number)
     and o.source_occasion is null
     and o.created_at > now()-interval '10 minutes'
  returning o.id into v_id;
  return v_id is not null;
end $$;
revoke all on function public.store_record_order_source(text,uuid,text) from public;
grant execute on function public.store_record_order_source(text,uuid,text) to anon, authenticated;
