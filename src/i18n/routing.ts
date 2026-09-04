import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  // Desteklenen diller. Yeni bir dil eklerken messages/<locale>.json da ekleyin.
  locales: ['tr', 'en'],

  // Varsayılan dil: Türkçe kök dizinde (/), İngilizce /en altında servis edilir.
  defaultLocale: 'tr',

  // 'as-needed' => /  (tr)  ve  /en  (en)
  // Simetrik URL istenirse 'always' yapın: /tr ve /en
  localePrefix: 'as-needed'
});

export type Locale = (typeof routing.locales)[number];
