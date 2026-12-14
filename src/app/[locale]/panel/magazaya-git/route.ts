import {NextResponse, type NextRequest} from 'next/server';
import {getPathname} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';
import {staffSession} from '@/lib/supabase/server';
import {maintenanceOn, PREVIEW_COOKIE} from '@/lib/maintenance';

/**
 * The panel's "View store" link. While maintenance is on, signed-in staff get the preview cookie first, so they see
 * the shop rather than the maintenance notice from any browser they sign in on. Everyone else simply lands on the
 * shop's home page (which shows the notice if the shop is closed).
 */
export async function GET(request: NextRequest, {params}: {params: Promise<{locale: string}>}) {
  const {locale: raw} = await params, locale = routing.locales.find(code => code === raw) ?? routing.defaultLocale;
  const response = NextResponse.redirect(new URL(getPathname({href: '/', locale}), request.url), 303);
  response.headers.set('Cache-Control', 'no-store');
  if (await maintenanceOn() && await staffSession()) {
    response.cookies.set(PREVIEW_COOKIE, '1', {httpOnly: false, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 12});
  }
  return response;
}
