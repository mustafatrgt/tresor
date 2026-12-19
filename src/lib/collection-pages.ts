/**
 * Where each category lives. A category opens on its own address: shop categories under /koleksiyonlar/<slug>
 * (/en/collections/<slug>), special days under /ozel-gunler/<slug> (/en/occasions/<slug>).
 *
 * This table is the only place that ties a category id (menu-categories.ts, store_categories) to its addresses.
 * The id never changes; the slugs are what visitors and search engines see. `content` names the page's text in
 * messages (SeoPages.pages.<content>); pages without it show the catalogue only.
 */
export type CollectionKind = 'collection' | 'occasion';
export type CollectionPage = {id: string; kind: CollectionKind; slug: {tr: string; en: string}; content?: string};

const collection = (id: string, en: string, content?: string, tr = id): CollectionPage => ({id, kind: 'collection', slug: {tr, en}, content});
const occasion = (id: string, en: string, content?: string, tr = id): CollectionPage => ({id, kind: 'occasion', slug: {tr, en}, content});

export const collectionPages: readonly CollectionPage[] = [
  collection('cicekler', 'flowers', 'flowers'),
  collection('dogum-gunu', 'birthday', 'birthday'),
  collection('cicek-ve-tatli', 'flowers-and-desserts', 'flowersAndDesserts'),
  collection('douceurs', 'desserts', undefined, 'tatlilar'),
  collection('tesekkurler', 'thank-you'),
  collection('icimden-geldi', 'just-because'),
  collection('yeni-is-tebrik', 'new-job'),
  collection('yil-donumu', 'anniversary'),
  collection('ozur-dilerim', 'sorry'),
  collection('tebrikler', 'congratulations'),
  collection('gecmis-olsun', 'get-well-soon'),
  collection('cocuga-hediyeler', 'gifts-for-children'),
  collection('hos-geldin-bebek', 'new-baby'),
  collection('ucan-balon', 'balloons'),
  collection('pelus-oyuncak', 'plush-toys'),
  collection('kurumsal', 'corporate-gifts'),
  collection('mesleklere-ozel', 'gifts-by-profession'),
  collection('buyuklerimize-ozel', 'for-grandparents'),
  // "Sevgiliye Özel" is the shop's Valentine's Day collection: one address, kept the same every year.
  occasion('sevgiliye-ozel', 'valentines-day', 'valentines', 'sevgililer-gunu'),
  occasion('anneler-gunu', 'mothers-day', 'mothers'),
  occasion('ogretmenler-gunu', 'teachers-day', 'teachers'),
  occasion('yilbasi', 'new-year', 'newYear'),
  occasion('babalar-gunu', 'fathers-day'),
  occasion('kadinlar-gunu', 'womens-day'),
  occasion('dostluk-gunu', 'friendship-day'),
  occasion('doktorlar-gunu', 'doctors-day'),
  occasion('hemsireler-gunu', 'nurses-day'),
  occasion('eczacilar-gunu', 'pharmacists-day'),
  occasion('dis-hekimleri-gunu', 'dentists-day'),
  occasion('muhendisler-gunu', 'engineers-day'),
  occasion('avukatlar-gunu', 'lawyers-day'),
  occasion('polisler-gunu', 'police-day'),
  occasion('veteriner-hekimler-gunu', 'veterinarians-day'),
  occasion('mezuniyet', 'graduation'),
  occasion('soz-nisan', 'engagement'),
  occasion('dugun-nikah', 'wedding'),
  occasion('ramazan-bayrami', 'eid-al-fitr'),
  occasion('kurban-bayrami', 'eid-al-adha')
];

/** Old filter values that now live on another page: `fleurs` became the flowers category, `cadeaux` the whole collection. */
const legacyCategories: Record<string, string | null> = {fleurs: 'cicekler', cadeaux: null};
/** Old `?occasion=` values and the category that now holds those products. */
const legacyOccasions: Record<string, string> = {teachers: 'ogretmenler-gunu', mothers: 'anneler-gunu', valentines: 'sevgiliye-ozel', birthday: 'dogum-gunu', anniversary: 'yil-donumu'};

const localeOf = (locale: string) => (locale === 'en' ? 'en' : 'tr');

export function collectionPage(id: string) {
  return collectionPages.find(page => page.id === id);
}

/** The page's link for `Link`, `redirect` or `getPathname` in the given language. */
export function collectionPageHref(page: CollectionPage, locale: string) {
  const slug = page.slug[localeOf(locale)];
  return page.kind === 'occasion' ? {pathname: '/ozel-gunler/[gun]' as const, params: {gun: slug}} : {pathname: '/koleksiyonlar/[kategori]' as const, params: {kategori: slug}};
}

/** A category's link by its id; an id without a page of its own falls back to the whole collection. */
export function categoryHref(id: string, locale: string) {
  const page = collectionPage(id);
  return page ? collectionPageHref(page, locale) : '/koleksiyonlar' as const;
}

/** Finds a page by its address in either language, so a link shared in one language still opens. */
export function findCollectionPage(kind: CollectionKind, slug: string, locale: string) {
  const pages = collectionPages.filter(page => page.kind === kind);
  return pages.find(page => page.slug[localeOf(locale)] === slug) ?? pages.find(page => page.slug.tr === slug || page.slug.en === slug);
}

/**
 * Where an old filtered collection address (`/koleksiyonlar?category=<id>` or `?occasion=<id>`) now lives:
 * a category page, or null for the whole collection.
 */
export function legacyCollectionTarget(category: string | null, occasionValue: string | null): CollectionPage | null {
  const id = category ? (Object.hasOwn(legacyCategories, category) ? legacyCategories[category] : category) : occasionValue ? (legacyOccasions[occasionValue] ?? occasionValue) : null;
  return id ? collectionPage(id) ?? null : null;
}
