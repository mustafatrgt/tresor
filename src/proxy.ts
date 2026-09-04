import createMiddleware from 'next-intl/middleware';
import {routing} from '@/i18n/routing';

// Next.js 16'da `middleware` dosya kuralı `proxy` olarak yeniden adlandırıldı.
// next-intl'in createMiddleware'i döndürdüğü fonksiyon aynı imzayı kullanır.
export default createMiddleware(routing);

export const config = {
  // API, statik dosyalar ve Next dahili yolları hariç her istek
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)'
};
