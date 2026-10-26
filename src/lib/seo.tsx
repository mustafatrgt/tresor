import type {Metadata} from 'next';
// Configure the real public origin before launch. Local previews must not be indexed.
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
export const canIndex = Boolean(siteUrl) && process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';
export function localizedPath(locale: string, path = '') {return `${locale === 'en' ? '/en' : ''}${path || '/'}`;}
export function pageMetadata(locale: string, path: string, title: string, description: string, image = '/images/trio.webp', noindex = false): Metadata {
  const url = siteUrl ? `${siteUrl}${localizedPath(locale, path)}` : undefined;
  return {title, description, alternates: siteUrl ? {canonical: url, languages: {tr: `${siteUrl}${localizedPath('tr', path)}`, en: `${siteUrl}${localizedPath('en', path)}`, 'x-default': `${siteUrl}${localizedPath('tr', path)}`}} : undefined, robots: {index: canIndex && !noindex, follow: !noindex}, openGraph: {title, description, type: 'website', siteName: 'Trésor', locale: locale === 'tr' ? 'tr_TR' : 'en_GB', url, images: [{url: image}]}, twitter: {card: 'summary_large_image', title, description, images: [image]}};
}
export function JsonLd({data}: {data: unknown}) {return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}/>;}
