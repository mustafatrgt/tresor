import type {MetadataRoute} from 'next';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {canIndex, localizedPath, siteUrl, type PageHref} from '@/lib/seo';
import {productHref} from '@/lib/product-path';
import {boxBuilderEnabled} from '@/lib/features';
import {collectionPageHref, collectionPages} from '@/lib/collection-pages';
import {filterCatalogue} from '@/lib/merchandising';
import {guideHref, guides} from '@/lib/guides';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 if (!canIndex || !siteUrl) return [];
 const {products}=await storeCatalogue();
 // Category and special-day pages with text or at least one product; an empty one is noindex until it is filled.
 const categories = collectionPages.filter(page => page.content || filterCatalogue(products, page.id, '').length > 0);
 // Each page once per language, at that language's own address (/koleksiyonlar and /en/collections).
 const paths: PageHref[] = ['/', '/koleksiyonlar', ...categories.map(page => (code: 'tr' | 'en') => collectionPageHref(page, code)), '/ozel-gunler', '/rehber', ...guides.map(guide => (code: 'tr' | 'en') => guideHref(guide, code)), ...(boxBuilderEnabled ? ['/kutunu-tasarla' as const] : []), '/hikayemiz', '/yardim', ...products.map(p => (code: 'tr' | 'en') => productHref(p, code))];
 return paths.flatMap(path => ['tr', 'en'].map(locale => ({url: `${siteUrl}${localizedPath(locale, path)}`, alternates: {languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`}}})));
}
