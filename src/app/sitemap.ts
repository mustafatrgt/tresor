import type {MetadataRoute} from 'next';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {canIndex, localizedPath, siteUrl} from '@/lib/seo';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 if (!canIndex || !siteUrl) return [];
 const {products}=await storeCatalogue();
 const paths = ['', '/ozel-gunler', '/koleksiyonlar', '/kutunu-tasarla', '/hikayemiz', '/yardim', ...products.map(p => `/urun/${p.slug}`)];
 return paths.flatMap(path => ['tr', 'en'].map(locale => ({url: `${siteUrl}${localizedPath(locale, path)}`, alternates: {languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`}}})));
}
