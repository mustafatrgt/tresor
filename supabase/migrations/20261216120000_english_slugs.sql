-- English product addresses: /en/product/<slug> reads the slug on the product's English copy.
-- Without one the English page uses the Turkish slug (store_products.slug), so the column is optional.
alter table public.store_product_translations add column if not exists slug text;
alter table public.store_product_translations drop constraint if exists store_product_translations_slug_format;
alter table public.store_product_translations add constraint store_product_translations_slug_format
 check (slug is null or (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100));
create unique index if not exists store_product_translations_locale_slug
 on public.store_product_translations (locale, slug) where slug is not null;

-- Existing products get an address from their English name ("Thank You, Dear Teacher" -> thank-you-dear-teacher).
-- Two products whose names give the same address keep the Turkish one until it is set in the panel.
with made as (
 select product_id,
  trim(both '-' from left(regexp_replace(
   lower(translate(replace(replace(name, '''', ''), '’', ''),
    'ÇĞİIÖŞÜÂÎÛçğıöşüâîûÉÈÊËéèêëÁÀÄáàäÓÒóòÚÙúùÑñ',
    'CGIIOSUAIUcgiosuaiuEEEEeeeeAAAaaaOOooUUuuNn')),
   '[^a-z0-9]+', '-', 'g'), 100)) as slug
 from public.store_product_translations
 where locale = 'en' and slug is null and name <> ''
), ranked as (
 select product_id, slug, count(*) over (partition by slug) as same
 from made
 where slug <> ''
)
update public.store_product_translations t
 set slug = ranked.slug
 from ranked
 where t.product_id = ranked.product_id and t.locale = 'en' and ranked.same = 1
  and not exists (select 1 from public.store_product_translations o where o.locale = 'en' and o.slug = ranked.slug);
