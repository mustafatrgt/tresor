-- Each flavour may also list the legal allergens it contains ("allergens": ["gluten", "milk", …]); the product page
-- shows them per flavour and counts them into the box's own declaration.
create or replace function store_private.valid_product_flavors(f jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(f) = 'array'
  and jsonb_array_length(f) <= 16
  and octet_length(f::text) <= 24000
  and not exists (
   select 1 from jsonb_array_elements(f) e(item)
   where jsonb_typeof(item) <> 'object'
    or exists (select 1 from jsonb_object_keys(item) k where k not in ('name','note','allergens','image'))
    or jsonb_typeof(item->'name') <> 'object'
    or exists (select 1 from jsonb_object_keys(item->'name') k where k not in ('tr','en'))
    or jsonb_typeof(item->'name'->'tr') <> 'string'
    or char_length(btrim(item->'name'->>'tr')) not between 1 and 60
    or (item->'name' ? 'en' and (jsonb_typeof(item->'name'->'en') <> 'string' or char_length(item->'name'->>'en') > 60))
    or (item ? 'note' and (
     jsonb_typeof(item->'note') <> 'object'
     or exists (select 1 from jsonb_each(item->'note') n(k, v) where k not in ('tr','en') or jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > 200)))
    or (item ? 'allergens' and (
     jsonb_typeof(item->'allergens') <> 'array'
     or jsonb_array_length(item->'allergens') > 14
     or exists (select 1 from jsonb_array_elements(item->'allergens') a(v) where jsonb_typeof(v) <> 'string' or (v #>> '{}') not in
      ('gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs'))))
    or not (item ? 'image')
    or (jsonb_typeof(item->'image') <> 'null' and (
     jsonb_typeof(item->'image') <> 'string'
     or not ((item->>'image') ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/product-media/[A-Za-z0-9_-]+/flavor-[a-f0-9-]{36}\.(webp|jpg|png)$'
          or (item->>'image') ~ '^showcase/flavors/[A-Za-z0-9-]+\.webp$')))), false);
$$;
