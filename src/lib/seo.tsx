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
export function pageMetadata(locale: string, path: PageHref, title: string, description: string, image = '/images/trio.webp', noindex = false): Metadata {
  const url = siteUrl ? `${siteUrl}${localizedPath(locale, path)}` : undefined;
  return {title, description, alternates: siteUrl ? {canonical: url, languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`, 'x-default': `${siteUrl}${localizedPath('tr', path)}`}} : undefined, robots: {index: canIndex && !noindex, follow: !noindex}, openGraph: {title, description, type: 'website', siteName: 'Trésor', locale: locale === 'tr' ? 'tr_TR' : 'en_GB', url, images: [{url: image}]}, twitter: {card: 'summary_large_image', title, description, images: [image]}};
}
export function JsonLd({data}: {data: unknown}) {return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}/>;}
