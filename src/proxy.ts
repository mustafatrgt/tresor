import createMiddleware from 'next-intl/middleware';
import {refreshStoreSession} from '@/lib/supabase/session';
import {NextResponse, type NextRequest} from 'next/server';
import {maintenanceExempt, maintenanceOn, PREVIEW_COOKIE} from '@/lib/maintenance';
import {routing} from '@/i18n/routing';
import {getPathname} from '@/i18n/navigation';
import {collectionPageHref, findCollectionPage, legacyCollectionTarget} from '@/lib/collection-pages';

// Next.js 16'da `middleware` dosya kuralı `proxy` olarak yeniden adlandırıldı.
// next-intl'in createMiddleware'i döndürdüğü fonksiyon aynı imzayı kullanır.
const internationalize = createMiddleware(routing);
// Panelin dili yalnızca adresten gelir. Mağazanın dil tercihini okuma veya değiştirme.
const panelLocale = createMiddleware({...routing, localeDetection: false, localeCookie: false});
export default async function proxy(request: NextRequest) {
 const path = request.nextUrl.pathname;
 if (/^\/(?:(?:tr|en)\/)?panel(?:\/|$)/.test(path)) {
  return refreshStoreSession(request, panelLocale(request));
 }
 // In maintenance every shop page shows the maintenance notice; sign-in pages, the panel and staff previews stay open.
 if (!maintenanceExempt(path) && !request.cookies.has(PREVIEW_COOKIE) && await maintenanceOn()) {
  const locale = /^\/en(\/|$)/.test(path) ? 'en' : 'tr';
  // Sent as 200: Vercel answers a 503 from the proxy with its own "deployment unavailable" page instead of ours.
  // Search engines are kept off the notice with noindex rather than the status code.
  const response = NextResponse.rewrite(new URL(`/${locale}/bakim`, request.url));
  response.headers.set('X-Robots-Tag', 'noindex');
  response.headers.set('Cache-Control', 'no-store');
  return response;
 }
 const moved = movedCollection(request);
 if (moved) return moved;
 return refreshStoreSession(request, internationalize(request));
}

/**
 * Categories used to be filters of one page (/koleksiyonlar?category=<id>, ?occasion=<id>). Each now has its own
 * address, so the old ones move there permanently (308) and search engines carry them over.
 */
function movedCollection(request: NextRequest) {
 const {pathname, searchParams} = request.nextUrl;
 // Resolve previously shared mixed-language links before static page rendering.
 const detail = /^\/(?:(en|tr)\/)?(koleksiyonlar|collections|ozel-gunler|occasions)\/([^/]+)\/?$/.exec(pathname);
 if (detail) {
  const [, prefix, section, slug] = detail;
  const locale = prefix === 'en' ? 'en' : 'tr';
  const kind = section === 'collections' || section === 'koleksiyonlar' ? 'collection' : 'occasion';
  const page = findCollectionPage(kind, slug, locale);
  if (!page || page.slug[locale] === slug) return null;
  const url = request.nextUrl.clone();
  // Keep explicit /tr so next-intl can update the language cookie.
  url.pathname = (prefix === 'tr' ? '/tr' : '') + getPathname({locale, href: collectionPageHref(page, locale)});
  return NextResponse.redirect(url, 308);
 }
 const match = /^(?:\/(tr|en))?\/(?:koleksiyonlar|collections)\/?$/.exec(pathname);
 if (!match || (!searchParams.has('category') && !searchParams.has('occasion'))) return null;
 const locale = match[1] === 'en' || pathname.startsWith('/en') ? 'en' : 'tr';
 const page = legacyCollectionTarget(searchParams.get('category'), searchParams.get('occasion'));
 const url = request.nextUrl.clone();
 url.pathname = getPathname({locale, href: page ? collectionPageHref(page, locale) : '/koleksiyonlar'});
 url.searchParams.delete('category'); url.searchParams.delete('occasion');
 return NextResponse.redirect(url, 308);
}

export const config = {
  // API, statik dosyalar ve Next dahili yolları hariç her istek
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)'
};
