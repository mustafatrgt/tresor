import createMiddleware from 'next-intl/middleware';
import {refreshStoreSession} from '@/lib/supabase/session';
import {NextResponse, type NextRequest} from 'next/server';
import {maintenanceExempt, maintenanceOn, PREVIEW_COOKIE} from '@/lib/maintenance';
import {routing} from '@/i18n/routing';

// Next.js 16'da `middleware` dosya kuralı `proxy` olarak yeniden adlandırıldı.
// next-intl'in createMiddleware'i döndürdüğü fonksiyon aynı imzayı kullanır.
const internationalize = createMiddleware(routing);
export default async function proxy(request: NextRequest) {
 const path = request.nextUrl.pathname;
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
 return refreshStoreSession(request, internationalize(request));
}

export const config = {
  // API, statik dosyalar ve Next dahili yolları hariç her istek
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)'
};
