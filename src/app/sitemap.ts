import type {MetadataRoute} from 'next';
import {products} from '@/lib/catalog';
import {canIndex, localizedPath, siteUrl} from '@/lib/seo';
export default function sitemap(): MetadataRoute.Sitemap {
 if (!canIndex || !siteUrl) return [];
 const paths = ['', '/koleksiyonlar', '/kutunu-tasarla', '/hikayemiz', '/yardim', ...products.map(p => `/urun/${p.slug}`)];
 return paths.flatMap(path => ['tr', 'en'].map(locale => ({url: `${siteUrl}${localizedPath(locale, path)}`, alternates: {languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`}}})));
}
