-- Product flavours: the medallions shown under a product's description, edited in the panel (photo and name).
-- Shape: an ordered array of at most 16 entries,
--   [{"name": {"tr": "Limon", "en": "Lemon"}, "image": "https://…/product-media/<id>/flavor-<uuid>.webp"}, …]
-- "image" is null for a flavour without a photo, or a relative path for the photos shipped with the site
-- ("showcase/flavors/…"). Staff with catalog.edit already update store_products directly (row policy), so only
-- the column and its check are new.

create function store_private.valid_product_flavors(f jsonb) returns boolean
language sql immutable set search_path='' as $$
 select coalesce(jsonb_typeof(f) = 'array'
  and jsonb_array_length(f) <= 16
  and octet_length(f::text) <= 12000
  and not exists (
   select 1 from jsonb_array_elements(f) e(item)
   where jsonb_typeof(item) <> 'object'
    or exists (select 1 from jsonb_object_keys(item) k where k not in ('name','image'))
    or jsonb_typeof(item->'name') <> 'object'
    or exists (select 1 from jsonb_object_keys(item->'name') k where k not in ('tr','en'))
    or jsonb_typeof(item->'name'->'tr') <> 'string'
    or char_length(btrim(item->'name'->>'tr')) not between 1 and 60
    or (item->'name' ? 'en' and (jsonb_typeof(item->'name'->'en') <> 'string' or char_length(item->'name'->>'en') > 60))
    or not (item ? 'image')
    or (jsonb_typeof(item->'image') <> 'null' and (
     jsonb_typeof(item->'image') <> 'string'
     or not ((item->>'image') ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/product-media/[A-Za-z0-9_-]+/flavor-[a-f0-9-]{36}\.(webp|jpg|png)$'
          or (item->>'image') ~ '^showcase/flavors/[A-Za-z0-9-]+\.webp$')))), false);
$$;
revoke all on function store_private.valid_product_flavors(jsonb) from public;
-- The check runs as whoever writes the row, so staff need to be able to call it.
grant execute on function store_private.valid_product_flavors(jsonb) to authenticated, service_role;

alter table public.store_products add column flavors jsonb not null default '[]'::jsonb
 constraint store_products_flavors_valid check (store_private.valid_product_flavors(flavors));

-- The four gift boxes on show today carry their flavours in the site code; move them here so the panel can edit them.
update public.store_products p set flavors = v.flavors
from (values
 ('tiramisu', '[
  {"name":{"tr":"Bitter Çikolata","en":"Dark Chocolate"},"image":"showcase/flavors/dolce-darkChocolate.webp"},
  {"name":{"tr":"Tiramisu","en":"Tiramisu"},"image":"showcase/flavors/dolce-tiramisu.webp"},
  {"name":{"tr":"Antep Fıstığı","en":"Pistachio"},"image":"showcase/flavors/dolce-pistachio.webp"},
  {"name":{"tr":"Tuzlu Karamel","en":"Salted Caramel"},"image":"showcase/flavors/dolce-saltedCaramel.webp"},
  {"name":{"tr":"Çilek","en":"Strawberry"},"image":"showcase/flavors/dolce-strawberry.webp"},
  {"name":{"tr":"Orman Meyveleri","en":"Forest Fruits"},"image":"showcase/flavors/dolce-forestFruits.webp"}]'::jsonb),
 ('baseCheesecake', '[
  {"name":{"tr":"Çilek","en":"Strawberry"},"image":"showcase/flavors/kaleido-strawberry.webp"},
  {"name":{"tr":"Mango","en":"Mango"},"image":"showcase/flavors/kaleido-mango.webp"},
  {"name":{"tr":"Antep Fıstığı","en":"Pistachio"},"image":"showcase/flavors/kaleido-pistachio.webp"},
  {"name":{"tr":"Yaban Mersini","en":"Blueberry"},"image":"showcase/flavors/kaleido-blueberry.webp"},
  {"name":{"tr":"Limon","en":"Lemon"},"image":"showcase/flavors/kaleido-lemon.webp"},
  {"name":{"tr":"Tuzlu Karamel","en":"Salted Caramel"},"image":"showcase/flavors/kaleido-saltedCaramel.webp"},
  {"name":{"tr":"Vanilya","en":"Vanilla"},"image":"showcase/flavors/kaleido-vanilla.webp"},
  {"name":{"tr":"Bitter Çikolata","en":"Dark Chocolate"},"image":"showcase/flavors/kaleido-darkChocolate.webp"}]'::jsonb),
 ('anadolu', '[
  {"name":{"tr":"Limon","en":"Lemon"},"image":"showcase/flavors/fiesta-lemon.webp"},
  {"name":{"tr":"Bitter Çikolata","en":"Dark Chocolate"},"image":"showcase/flavors/fiesta-darkChocolate.webp"},
  {"name":{"tr":"Crumble","en":"Crumble"},"image":"showcase/flavors/fiesta-crumble.webp"},
  {"name":{"tr":"Çilek","en":"Strawberry"},"image":"showcase/flavors/fiesta-strawberry.webp"},
  {"name":{"tr":"Antep Fıstığı","en":"Pistachio"},"image":"showcase/flavors/fiesta-pistachio.webp"},
  {"name":{"tr":"Karamel & Fındık","en":"Caramel & Hazelnut"},"image":"showcase/flavors/fiesta-caramelHazelnut.webp"},
  {"name":{"tr":"Ahududu","en":"Raspberry"},"image":"showcase/flavors/fiesta-raspberry.webp"},
  {"name":{"tr":"Tiramisu","en":"Tiramisu"},"image":"showcase/flavors/fiesta-tiramisu.webp"}]'::jsonb),
 ('sanSebastianMagnum', '[
  {"name":{"tr":"Çilekli Krema","en":"Strawberry Cream"},"image":"showcase/flavors/votre-palais-strawberryCream.webp"},
  {"name":{"tr":"Tiramisu","en":"Tiramisu"},"image":"showcase/flavors/votre-palais-tiramisu.webp"},
  {"name":{"tr":"Yaban Mersini","en":"Blueberry"},"image":"showcase/flavors/votre-palais-blueberry.webp"},
  {"name":{"tr":"Antep Fıstığı","en":"Pistachio"},"image":"showcase/flavors/votre-palais-pistachio.webp"},
  {"name":{"tr":"Bitter Çikolata","en":"Dark Chocolate"},"image":"showcase/flavors/votre-palais-darkChocolate.webp"}]'::jsonb)
) as v(id, flavors)
where p.id = v.id and p.flavors = '[]'::jsonb;
