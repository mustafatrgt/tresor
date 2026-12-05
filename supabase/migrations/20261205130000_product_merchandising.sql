-- Merchandising: "was" prices for discounts and best-seller ranking for catalogue labels and sorting.

-- The price shown struck through. A discount is displayed only while it is higher than price_cents,
-- so raising the price later simply hides the discount instead of failing the update.
alter table public.store_products
  add column if not exists compare_at_price_cents integer
    check (compare_at_price_cents is null or compare_at_price_cents between 1 and 999999999),
  -- Lets the shop label a product "best seller" by hand, e.g. before there are enough orders.
  add column if not exists bestseller_pinned boolean not null default false;

-- Popularity order of active products over the last 90 days. Only the order is exposed, never
-- quantities or revenue. Pinned products come first; products with no sales are left out.
create or replace function public.store_bestsellers()
returns table(product_id text, rank integer)
language sql stable security definer set search_path = '' as $$
  with sales as (
    select i.product_id, sum(i.quantity)::integer as units
    from public.store_order_items i
    join public.store_orders o on o.id = i.order_id
    where o.status not in ('draft','cancelled')
      and o.created_at > now() - interval '90 days'
      and i.product_id is not null
    group by i.product_id
  )
  select p.id, (row_number() over (order by p.bestseller_pinned desc, coalesce(s.units,0) desc, p.id))::integer
  from public.store_products p
  left join sales s on s.product_id = p.id
  where p.status = 'active' and (p.bestseller_pinned or coalesce(s.units,0) > 0)
  order by 2
  limit 60;
$$;
revoke all on function public.store_bestsellers() from public;
grant execute on function public.store_bestsellers() to anon, authenticated;
