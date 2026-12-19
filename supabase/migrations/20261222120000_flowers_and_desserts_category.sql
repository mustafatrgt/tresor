-- "Çiçek ve Tatlı" category (/koleksiyonlar/cicek-ve-tatli, /en/collections/flowers-and-desserts) and the sets in it.
-- Products are matched by id or by their Turkish slug, so a set re-entered in the panel under a new id is still
-- found. Products that are missing are skipped; assign them in the panel later. Safe to run more than once.
insert into public.store_categories(id,slug,name,position) values
('cicek-ve-tatli','cicek-ve-tatli','{"tr": "Çiçek ve Tatlı", "en": "Flowers & Desserts"}'::jsonb,12)
on conflict (id) do nothing;

insert into public.store_product_categories(product_id,category_id)
select id,'cicek-ve-tatli' from public.store_products
where id in ('sanSebastianBouquet','cheesecakeBouquet','cheesecakeBouquetBearBalloon','sanSebastianPandaFlowers','mermaidTiramisuFlowersBalloon','chickBouquet')
   or slug in ('san-sebastian-buket-cicek','base-cheesecake-buket-cicek','base-cheesecake-buket-cicek-pelus-ayicik-ucan-balon','san-sebastian-magnum-panda-ucan-balon-cicek','denizkizi-tiramisu-cicek-balon','civciv-buket-cicek')
on conflict do nothing;
