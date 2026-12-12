import type {MetadataRoute} from 'next';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {canIndex, localizedPath, siteUrl, type PageHref} from '@/lib/seo';
import {productHref} from '@/lib/product-path';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 if (!canIndex || !siteUrl) return [];
 const {products}=await storeCatalogue();
 // Each page once per language, at that language's own address (/koleksiyonlar and /en/collections).
 const paths: PageHref[] = ['/', '/ozel-gunler', '/koleksiyonlar', '/kutunu-tasarla', '/hikayemiz', '/yardim', ...products.map(p => (code: 'tr' | 'en') => productHref(p, code))];
 return paths.flatMap(path => ['tr', 'en'].map(locale => ({url: `${siteUrl}${localizedPath(locale, path)}`, alternates: {languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`}}})));
}
