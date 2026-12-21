import type {Metadata} from 'next';
import {getPathname} from '@/i18n/navigation';
import type {Locale} from '@/i18n/routing';
/** A page of the shop: its route (`/koleksiyonlar`), or, when its address differs by language (products, legal pages), a function giving it per language. */
export type PageHref = Parameters<typeof getPathname>[0]['href'] | ((locale: Locale) => Parameters<typeof getPathname>[0]['href']);
// Configure the real public origin before launch. Local previews must not be indexed.
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
export const canIndex = Boolean(siteUrl) && process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';
/** The page's address in the given language: /koleksiyonlar, /en/collections, /en/product/<english slug>. */
export function localizedPath(locale: string, page: PageHref = '/') {const code = locale === 'en' ? 'en' : 'tr'; return getPathname({locale: code, href: typeof page === 'function' ? page(code) : page});}
export function pageMetadata(locale: string, path: PageHref, title: string, description: string, image = '/images/og-tresor.webp', noindex = false): Metadata {
  const url = siteUrl ? `${siteUrl}${localizedPath(locale, path)}` : undefined;
  return {title, description, alternates: siteUrl ? {canonical: url, languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`, 'x-default': `${siteUrl}${localizedPath('tr', path)}`}} : undefined, robots: {index: canIndex && !noindex, follow: !noindex}, openGraph: {title, description, type: 'website', siteName: 'Trésor', locale: locale === 'tr' ? 'tr_TR' : 'en_GB', url, images: [{url: image}]}, twitter: {card: 'summary_large_image', title, description, images: [image]}};
}
export function JsonLd({data}: {data: unknown}) {return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}/>;}
/** The page's full public address in the given language; only meaningful once `siteUrl` is set. */
export function absoluteUrl(locale: string, page: PageHref = '/') {return `${siteUrl ?? ''}${localizedPath(locale, page)}`;}
/** A file under public/ (or an address already absolute) as a full URL. */
export function absoluteAsset(path: string) {return /^https?:\/\//.test(path) ? path : `${siteUrl ?? ''}${path.startsWith('/') ? '' : '/'}${path}`;}
/** The page's place in the shop for search results: home first, the page itself last. Rendered only once `siteUrl` is set. */
export function BreadcrumbJsonLd({locale, items}: {locale: string; items: {name: string; page: PageHref}[]}) {
  return siteUrl ? <JsonLd data={{'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((item, index) => ({'@type': 'ListItem', position: index + 1, name: item.name, item: absoluteUrl(locale, item.page)}))}}/> : null;
}
