/**
 * Guide articles (/rehber/<slug>, /en/guide/<slug>). To add one: add an entry here, newest first, and its copy
 * under Guides.articles.<key> in messages/tr.json and messages/en.json (title, description, h1, intro, sections,
 * closing; same format as the category texts, see src/lib/rich-text.ts).
 */
export type Guide = {key: string; slug: {tr: string; en: string}; published: string; updated?: string; image: string};

export const guides: readonly Guide[] = [
  {key: 'flowerMeanings', slug: {tr: 'ciceklerin-anlami', en: 'flower-meanings'}, published: '2026-12-20', image: '/images/categories/flowers.webp'},
  {key: 'giftIdeas', slug: {tr: 'anlamli-hediye-fikirleri', en: 'meaningful-gift-ideas'}, published: '2026-12-20', image: '/images/categories/gifts.webp'}
];

const localeOf = (locale: string) => (locale === 'en' ? 'en' : 'tr');

export function guideHref(guide: Guide, locale: string) {
  return {pathname: '/rehber/[slug]' as const, params: {slug: guide.slug[localeOf(locale)]}};
}

/** Finds an article by its address in either language. */
export function findGuide(slug: string, locale: string) {
  return guides.find(guide => guide.slug[localeOf(locale)] === slug) ?? guides.find(guide => guide.slug.tr === slug || guide.slug.en === slug);
}
