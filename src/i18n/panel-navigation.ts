import {createNavigation} from 'next-intl/navigation';
import {routing} from './routing';

// Panel bağlantıları: panel yolları iki dilde de aynıdır (/panel/..., /en/panel/...), bu yüzden mağazanın
// dile göre adres tablosu (routing.pathnames) burada kullanılmaz ve /panel/siparisler/<id> gibi yollar
// düz metin olarak verilebilir. Mağaza sayfasına giden bir panel bağlantısı @/i18n/navigation kullanmalıdır.
export const {Link, redirect, usePathname, useRouter, getPathname} = createNavigation({
  locales: routing.locales,
  defaultLocale: routing.defaultLocale,
  localePrefix: routing.localePrefix
});
