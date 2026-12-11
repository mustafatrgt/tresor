-- Product facts: product weight, boxed weight, product size, storage advice and the allergen declaration.
-- Shape (every key optional; weights in grams, size in centimetres):
--   {"weight": 1200, "boxWeight": 1650, "size": {"w": 24, "l": 24, "h": 9.5},
--    "storage": {"tr": "...", "en": "..."}, "allergens": {"contains": ["milk"], "traces": ["nuts"]}}
-- "allergens" is present only once the shop has checked them; an empty "contains" then means none of the 14.
-- Staff with catalog.edit already update store_products directly (row policy), so only the column and its check are new.

create function store_private.valid_product_facts(f jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(f) = 'object'
  and octet_length(f::text) <= 4000
  and not exists (select 1 from jsonb_object_keys(f) k where k not in ('weight','boxWeight','size','storage','allergens'))
  and (not f ? 'weight' or (jsonb_typeof(f->'weight') = 'number' and (f->>'weight') ~ '^[0-9]+$' and (f->>'weight')::int between 1 and 50000))
  and (not f ? 'boxWeight' or (jsonb_typeof(f->'boxWeight') = 'number' and (f->>'boxWeight') ~ '^[0-9]+$' and (f->>'boxWeight')::int between 1 and 50000))
  and (not f ? 'size' or (
   jsonb_typeof(f->'size') = 'object'
   and (select count(*) from jsonb_object_keys(f->'size')) = 3
   and coalesce((select bool_and(k in ('w','l','h') and jsonb_typeof(v) = 'number' and (v #>> '{}') ~ '^[0-9]+(\.[0-9])?$'
        and (v #>> '{}')::numeric > 0 and (v #>> '{}')::numeric <= 300) from jsonb_each(f->'size') e(k, v)), false)))
  and (not f ? 'storage' or (
   jsonb_typeof(f->'storage') = 'object'
   and coalesce((select bool_and(k in ('tr','en') and jsonb_typeof(v) = 'string' and char_length(v #>> '{}') between 1 and 300)
        from jsonb_each(f->'storage') e(k, v)), true)))
  and (not f ? 'allergens' or (
   jsonb_typeof(f->'allergens') = 'object'
   and jsonb_typeof(f->'allergens'->'contains') = 'array' and jsonb_typeof(f->'allergens'->'traces') = 'array'
   and not exists (select 1 from jsonb_object_keys(f->'allergens') k where k not in ('contains','traces'))
   and not exists (
    select 1 from jsonb_array_elements((f->'allergens'->'contains') || (f->'allergens'->'traces')) e(a)
    where jsonb_typeof(e.a) <> 'string' or (e.a #>> '{}') not in
     ('gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs'))
   and not exists (
    select 1 from jsonb_array_elements_text(f->'allergens'->'contains') c
    join jsonb_array_elements_text(f->'allergens'->'traces') t on t = c))), false);
$$;
revoke all on function store_private.valid_product_facts(jsonb) from public;
-- The check runs as whoever writes the row, so staff need to be able to call it.
grant execute on function store_private.valid_product_facts(jsonb) to authenticated, service_role;

alter table public.store_products add column facts jsonb not null default '{}'::jsonb
 constraint store_products_facts_valid check (store_private.valid_product_facts(facts));
