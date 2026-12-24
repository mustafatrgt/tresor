import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  // Desteklenen diller. Yeni bir dil eklerken messages/<locale>.json da ekleyin.
  locales: ['tr', 'en'],

  // Varsayılan dil: Türkçe kök dizinde (/), İngilizce /en altında servis edilir.
  defaultLocale: 'tr',
  // Dil yalnızca adresten belirlenir. Tarayıcı ve eski çerezler Türkçe bağlantıları değiştirmez.
  localeDetection: false,
  localeCookie: false,

  // 'as-needed' => /  (tr)  ve  /en  (en)
  // Simetrik URL istenirse 'always' yapın: /tr ve /en
  localePrefix: 'as-needed',

  // Mağaza sayfalarının dile göre adresleri. Anahtar, src/app/[locale] altındaki klasör yoludur;
  // İngilizce ziyaretçi aynı sayfayı /en/collections, /en/product/<slug> gibi İngilizce adreslerde görür.
  // Burada olmayan yollar (panel, auth) iki dilde de aynı kalır: bağlantılar için bkz. @/i18n/panel-navigation.
  pathnames: {
    '/': '/',
    '/koleksiyonlar': {tr: '/koleksiyonlar', en: '/collections'},
    // Category and special-day slugs differ by language: see src/lib/collection-pages.ts.
    '/koleksiyonlar/[kategori]': {tr: '/koleksiyonlar/[kategori]', en: '/collections/[kategori]'},
    '/ozel-gunler': {tr: '/ozel-gunler', en: '/occasions'},
    '/ozel-gunler/[gun]': {tr: '/ozel-gunler/[gun]', en: '/occasions/[gun]'},
    '/rehber': {tr: '/rehber', en: '/guide'},
    // Article slugs differ by language: see src/lib/guides.ts.
    '/rehber/[slug]': {tr: '/rehber/[slug]', en: '/guide/[slug]'},
    '/urun/[slug]': {tr: '/urun/[slug]', en: '/product/[slug]'},
    '/sepet': {tr: '/sepet', en: '/cart'},
    '/odeme': {tr: '/odeme', en: '/checkout'},
    '/hesabim': {tr: '/hesabim', en: '/account'},
    '/favorilerim': {tr: '/favorilerim', en: '/favorites'},
    '/siparis-takibi': {tr: '/siparis-takibi', en: '/track-order'},
    '/yardim': {tr: '/yardim', en: '/help'},
    '/hikayemiz': {tr: '/hikayemiz', en: '/our-story'},
    '/gizlilik': {tr: '/gizlilik', en: '/legal'},
    '/gizlilik/[slug]': {tr: '/gizlilik/[slug]', en: '/legal/[slug]'},
    '/sifremi-unuttum': {tr: '/sifremi-unuttum', en: '/forgot-password'},
    '/sifre-yenile': {tr: '/sifre-yenile', en: '/reset-password'},
    '/bakim': {tr: '/bakim', en: '/maintenance'},
    '/auth/callback': '/auth/callback',
    '/auth/recovery': '/auth/recovery',
    '/panel': '/panel'
  }
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
