/**
 * Product addresses. Each product has a Turkish slug (/urun/<slug>) and may have an English one
 * (/en/product/<slugEn>); without an English slug the English page uses the Turkish one.
 */
type Sluggable = {slug: string; slugEn?: string | null};

export function localizedSlug(product: Sluggable, locale: string) {
  return locale === 'en' && product.slugEn ? product.slugEn : product.slug;
}

/** The product's link for `Link`, `redirect` or `getPathname` in the given language. */
export function productHref(product: Sluggable, locale: string) {
  return {pathname: '/urun/[slug]' as const, params: {slug: localizedSlug(product, locale)}};
}

/** Finds a product by its address in either language, so a link shared in one language still opens. */
export function findBySlug<T extends Sluggable>(items: readonly T[], slug: string, locale: string) {
  return items.find(item => localizedSlug(item, locale) === slug) ?? items.find(item => item.slug === slug || item.slugEn === slug);
}

