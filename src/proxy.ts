import createMiddleware from 'next-intl/middleware';
import {refreshStoreSession} from '@/lib/supabase/session';
import type {NextRequest} from 'next/server';
import {routing} from '@/i18n/routing';

// Next.js 16'da `middleware` dosya kuralı `proxy` olarak yeniden adlandırıldı.
// next-intl'in createMiddleware'i döndürdüğü fonksiyon aynı imzayı kullanır.
const internationalize = createMiddleware(routing);
export default async function proxy(request: NextRequest) {
 return refreshStoreSession(request, internationalize(request));
}

export const config = {
  // API, statik dosyalar ve Next dahili yolları hariç her istek
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)'
};
