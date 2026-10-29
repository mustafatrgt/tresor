-- Additive commerce schema. Existing operations tables are intentionally untouched.
create schema if not exists store_private;
revoke all on schema store_private from public;
grant usage on schema store_private to authenticated;

create table public.store_staff (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('owner','admin','operator')),
 active boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.store_staff enable row level security;
create policy staff_self on public.store_staff for select to authenticated using(user_id=(select auth.uid()));
grant select on public.store_staff to authenticated;
-- Private lookup avoids recursive staff policies. Roles can only be assigned by trusted SQL.
create function store_private.has_role(allowed text[]) returns boolean
language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and exists(select 1 from public.store_staff where user_id=auth.uid() and active and role=any(allowed));
$$;
revoke all on function store_private.has_role(text[]) from public;
grant execute on function store_private.has_role(text[]) to authenticated;

create table public.store_products (
 id text primary key, slug text not null unique, sku text not null unique,
 kind text not null check(kind in ('gift','standard')), status text not null default 'draft' check(status in ('draft','active','archived')),
 price_cents integer not null check(price_cents>=0), currency text not null default 'TRY' check(currency='TRY'),
 track_inventory boolean not null default false, presentation jsonb not null default '{}', seo jsonb not null default '{}',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index store_products_active on public.store_products(created_at desc) where status='active';
create table public.store_product_translations (
 product_id text references public.store_products(id) on delete cascade, locale text check(locale in ('tr','en')),
 name text not null, summary text not null default '', description text not null default '', details jsonb not null default '{}',
 primary key(product_id,locale)
);
create table public.store_product_media (
 id uuid primary key default gen_random_uuid(), product_id text not null references public.store_products(id) on delete cascade,
 path text not null, alt jsonb not null default '{}', position integer not null default 0 check(position>=0), width integer check(width>0), height integer check(height>0),
 unique(product_id,position)
);
create table public.store_categories (
 id text primary key, parent_id text references public.store_categories(id), slug text unique not null,
 name jsonb not null, position integer not null default 0, active boolean not null default true, check(parent_id is distinct from id)
);
create index store_categories_parent on public.store_categories(parent_id);
create table public.store_product_categories (
 product_id text references public.store_products(id) on delete cascade, category_id text references public.store_categories(id) on delete cascade,
 primary key(product_id,category_id)
);
create index store_product_categories_category on public.store_product_categories(category_id,product_id);
create table public.store_variants (
 id uuid primary key default gen_random_uuid(), product_id text not null references public.store_products(id) on delete cascade,
 sku text not null unique, options jsonb not null default '{}', price_cents integer check(price_cents>=0), active boolean not null default true
);
create index store_variants_product on public.store_variants(product_id);
create table public.store_bundle_items (
 bundle_variant_id uuid references public.store_variants(id) on delete cascade,
 component_variant_id uuid references public.store_variants(id), quantity integer not null check(quantity>0),
 primary key(bundle_variant_id,component_variant_id), check(bundle_variant_id<>component_variant_id)
);
create index store_bundle_component on public.store_bundle_items(component_variant_id);
create table public.store_inventory (
 variant_id uuid primary key references public.store_variants(id) on delete cascade,
 on_hand integer not null default 0 check(on_hand>=0), reserved integer not null default 0 check(reserved>=0 and reserved<=on_hand),
 low_stock_threshold integer not null default 3 check(low_stock_threshold>=0), updated_at timestamptz not null default now()
);
create table public.store_stock_movements (
 id uuid primary key default gen_random_uuid(), variant_id uuid not null references public.store_variants(id), delta integer not null check(delta<>0),
 reason text not null, actor_id uuid references auth.users(id), created_at timestamptz not null default now()
);
create index store_stock_movements_variant on public.store_stock_movements(variant_id,created_at desc);
create table public.store_cross_sells (
 id uuid primary key default gen_random_uuid(), source_product_id text not null references public.store_products(id) on delete cascade,
 target_product_id text not null references public.store_products(id) on delete cascade,
 placement text not null default 'product' check(placement in ('product','cart','checkout')), priority integer not null default 0,
 active boolean not null default true, starts_at timestamptz, ends_at timestamptz,
 unique(source_product_id,target_product_id,placement), check(source_product_id<>target_product_id), check(ends_at is null or starts_at is null or ends_at>starts_at)
);
create index store_cross_sells_source on public.store_cross_sells(source_product_id,placement,priority) where active;
create index store_cross_sells_target on public.store_cross_sells(target_product_id);
create table public.store_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade, full_name text not null default '', phone text,
 locale text not null default 'tr' check(locale in ('tr','en')), marketing_consent_at timestamptz, created_at timestamptz not null default now()
);
create table public.store_addresses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 label text not null, recipient text not null, phone text not null, city text not null, district text not null, street text not null,
 postal_code text, country_code text not null default 'TR', created_at timestamptz not null default now()
);
create index store_addresses_user on public.store_addresses(user_id);
create table public.store_favorites (
 user_id uuid references auth.users(id) on delete cascade, product_id text references public.store_products(id) on delete cascade,
 created_at timestamptz not null default now(), primary key(user_id,product_id)
);
create index store_favorites_product on public.store_favorites(product_id);
create table public.store_delivery_zones (
 id uuid primary key default gen_random_uuid(), name text not null, city text not null, districts text[] not null,
 fee_cents integer not null check(fee_cents>=0), active boolean not null default false
);
create table public.store_delivery_slots (
 id uuid primary key default gen_random_uuid(), zone_id uuid not null references public.store_delivery_zones(id),
 starts_at timestamptz not null, ends_at timestamptz not null, cutoff_at timestamptz not null,
 capacity integer not null check(capacity>0), reserved integer not null default 0 check(reserved>=0 and reserved<=capacity),
 check(ends_at>starts_at), check(cutoff_at<=starts_at), unique(zone_id,starts_at)
);
create table public.store_orders (
 id uuid primary key default gen_random_uuid(), number bigint generated always as identity unique,
 user_id uuid references auth.users(id), idempotency_key uuid not null unique,
 status text not null default 'draft' check(status in ('draft','pending_payment','confirmed','preparing','out_for_delivery','delivered','cancelled')),
 payment_status text not null default 'unpaid' check(payment_status in ('unpaid','paid','partially_refunded','refunded')),
 currency text not null default 'TRY' check(currency='TRY'), subtotal_cents integer not null check(subtotal_cents>=0),
 discount_cents integer not null default 0 check(discount_cents>=0 and discount_cents<=subtotal_cents),
 delivery_cents integer not null default 0 check(delivery_cents>=0), total_cents integer generated always as (subtotal_cents-discount_cents+delivery_cents) stored,
 delivery_address jsonb not null, billing_address jsonb, delivery_slot_id uuid references public.store_delivery_slots(id),
 gift_message text check(char_length(gift_message)<=500), email text not null, created_at timestamptz not null default now(),
 check(status not in ('confirmed','preparing','out_for_delivery','delivered') or payment_status in ('paid','partially_refunded'))
);
create index store_orders_user on public.store_orders(user_id,created_at desc);
create index store_orders_status on public.store_orders(status,created_at desc);
create index store_orders_slot on public.store_orders(delivery_slot_id);
create table public.store_order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.store_orders(id) on delete cascade,
 variant_id uuid references public.store_variants(id), product_id text references public.store_products(id),
 name_snapshot text not null, sku_snapshot text not null, unit_price_cents integer not null check(unit_price_cents>=0),
 quantity integer not null check(quantity between 1 and 100), configuration jsonb not null default '{}',
 line_total_cents integer generated always as(unit_price_cents*quantity) stored
);
create index store_order_items_order on public.store_order_items(order_id);
create index store_order_items_product on public.store_order_items(product_id);
create index store_order_items_variant on public.store_order_items(variant_id);
create table public.store_order_events (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.store_orders(id) on delete cascade,
 status text not null, note text, actor_id uuid references auth.users(id), created_at timestamptz not null default now()
);
create index store_order_events_order on public.store_order_events(order_id,created_at);
create table public.store_coupons (
 id uuid primary key default gen_random_uuid(), code text unique not null check(code=upper(code)),
 kind text not null check(kind in ('fixed','percent')), value integer not null check(value>0),
 minimum_cents integer not null default 0 check(minimum_cents>=0), usage_limit integer check(usage_limit>0),
 starts_at timestamptz not null default now(), ends_at timestamptz, active boolean not null default false,
 check(kind<>'percent' or value<=100), check(ends_at is null or ends_at>starts_at)
);
create table public.store_coupon_redemptions (
 coupon_id uuid references public.store_coupons(id), order_id uuid references public.store_orders(id),
 user_id uuid references auth.users(id), created_at timestamptz not null default now(), primary key(coupon_id,order_id)
);
create index store_coupon_redemptions_order on public.store_coupon_redemptions(order_id);
create index store_coupon_redemptions_user on public.store_coupon_redemptions(user_id);
create table public.store_audit_log (
 id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users(id), table_name text not null,
 record_id text, action text not null, created_at timestamptz not null default now()
);
create index store_audit_log_created on public.store_audit_log(created_at desc);

-- Deny by default, then grant explicit policies. No customer writes to prices, inventory or orders.
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='public' and tablename like 'store\_%' and tablename<>'store_staff' loop
 execute format('alter table public.%I enable row level security',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy staff_read on public.%I for select to authenticated using ((select store_private.has_role(array[''owner'',''admin'',''operator''])))',t);
 end loop;
 foreach t in array array['store_products','store_product_translations','store_product_media','store_categories','store_product_categories','store_variants','store_bundle_items','store_cross_sells','store_delivery_zones','store_delivery_slots','store_coupons'] loop
 execute format('grant insert,update,delete on public.%I to authenticated',t);
 execute format('create policy admin_write on public.%I for all to authenticated using ((select store_private.has_role(array[''owner'',''admin'']))) with check ((select store_private.has_role(array[''owner'',''admin''])))',t);
 end loop;
end $$;
grant select on public.store_products,public.store_product_translations,public.store_product_media,public.store_categories,public.store_product_categories,public.store_variants,public.store_cross_sells to anon;
create policy catalog_public on public.store_products for select to anon,authenticated using(status='active');
create policy categories_public on public.store_categories for select to anon,authenticated using(active);
create policy translations_public on public.store_product_translations for select to anon,authenticated using(exists(select 1 from public.store_products p where p.id=product_id and p.status='active'));
create policy media_public on public.store_product_media for select to anon,authenticated using(exists(select 1 from public.store_products p where p.id=product_id and p.status='active'));
create policy category_products_public on public.store_product_categories for select to anon,authenticated using(exists(select 1 from public.store_products p where p.id=product_id and p.status='active') and exists(select 1 from public.store_categories c where c.id=category_id and c.active));
create policy variants_public on public.store_variants for select to anon,authenticated using(active and exists(select 1 from public.store_products p where p.id=product_id and p.status='active'));
create policy recommendations_public on public.store_cross_sells for select to anon,authenticated using(active and (starts_at is null or starts_at<=now()) and (ends_at is null or ends_at>now()) and exists(select 1 from public.store_products p where p.id=source_product_id and p.status='active') and exists(select 1 from public.store_products p where p.id=target_product_id and p.status='active'));
do $$ declare t text; begin
 foreach t in array array['store_profiles','store_addresses','store_favorites'] loop
 execute format('grant insert,update,delete on public.%I to authenticated',t);
 execute format('create policy own_rows on public.%I for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()))',t);
 end loop;
end $$;
create policy own_orders on public.store_orders for select to authenticated using(user_id=(select auth.uid()));
create policy own_order_items on public.store_order_items for select to authenticated using(exists(select 1 from public.store_orders o where o.id=order_id and o.user_id=(select auth.uid())));
create policy own_order_events on public.store_order_events for select to authenticated using(exists(select 1 from public.store_orders o where o.id=order_id and o.user_id=(select auth.uid())));
-- Audit deliberately records identifiers only, never address/contact snapshots.
create function store_private.audit_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.store_audit_log(actor_id,table_name,record_id,action) values(auth.uid(),tg_table_name,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id'),tg_op);
 return coalesce(new,old);
end $$;
revoke all on function store_private.audit_change() from public;
create trigger product_audit after insert or update or delete on public.store_products for each row execute function store_private.audit_change();
create trigger recommendation_audit after insert or update or delete on public.store_cross_sells for each row execute function store_private.audit_change();
