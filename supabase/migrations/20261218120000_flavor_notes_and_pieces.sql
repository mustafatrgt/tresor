-- Flavours may carry a short line of what is in them ("note": {"tr": "…", "en": "…"}, each at most 200 characters),
-- shown under the flavour's name. Product facts may give the number of pieces in the box ("pieces", 1–100), so the
-- shop can show "5 slices × 200 g" next to the weight.

create or replace function store_private.valid_product_flavors(f jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(f) = 'array'
  and jsonb_array_length(f) <= 16
  and octet_length(f::text) <= 24000
  and not exists (
   select 1 from jsonb_array_elements(f) e(item)
   where jsonb_typeof(item) <> 'object'
    or exists (select 1 from jsonb_object_keys(item) k where k not in ('name','note','image'))
    or jsonb_typeof(item->'name') <> 'object'
    or exists (select 1 from jsonb_object_keys(item->'name') k where k not in ('tr','en'))
    or jsonb_typeof(item->'name'->'tr') <> 'string'
    or char_length(btrim(item->'name'->>'tr')) not between 1 and 60
    or (item->'name' ? 'en' and (jsonb_typeof(item->'name'->'en') <> 'string' or char_length(item->'name'->>'en') > 60))
    or (item ? 'note' and (
     jsonb_typeof(item->'note') <> 'object'
     or exists (select 1 from jsonb_each(item->'note') n(k, v) where k not in ('tr','en') or jsonb_typeof(v) <> 'string' or char_length(v #>> '{}') > 200)))
    or not (item ? 'image')
    or (jsonb_typeof(item->'image') <> 'null' and (
     jsonb_typeof(item->'image') <> 'string'
     or not ((item->>'image') ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/product-media/[A-Za-z0-9_-]+/flavor-[a-f0-9-]{36}\.(webp|jpg|png)$'
          or (item->>'image') ~ '^showcase/flavors/[A-Za-z0-9-]+\.webp$')))), false);
$$;

create or replace function store_private.valid_product_facts(f jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(f) = 'object'
  and octet_length(f::text) <= 4000
  and not exists (select 1 from jsonb_object_keys(f) k where k not in ('weight','boxWeight','pieces','size','storage','allergens'))
  and (not f ? 'weight' or (jsonb_typeof(f->'weight') = 'number' and (f->>'weight') ~ '^[0-9]+$' and (f->>'weight')::int between 1 and 50000))
  and (not f ? 'boxWeight' or (jsonb_typeof(f->'boxWeight') = 'number' and (f->>'boxWeight') ~ '^[0-9]+$' and (f->>'boxWeight')::int between 1 and 50000))
  and (not f ? 'pieces' or (jsonb_typeof(f->'pieces') = 'number' and (f->>'pieces') ~ '^[0-9]+$' and (f->>'pieces')::int between 1 and 100))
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
