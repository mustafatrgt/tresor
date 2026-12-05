import type {Product} from '@/lib/catalog';

/**
 * Sample discounts and labels so the merchandising UI can be seen during development.
 *
 * Only active under `next dev`, never in a production build: showing invented "was" prices to real
 * customers would be misleading (and regulated in Türkiye). It also switches itself off as soon as the
 * store has real merchandising data (any compare-at price or best-seller rank), and can be turned off
 * with MERCH_DEMO=off in .env.local.
 */
const discounts: Record<string, number> = {
  // slug → price before the discount, in kuruş
  anadolu: 219000,
  tiramisu: 249000,
  'pelus-panda': 159900,
  'magnolia-klasik': 210000,
  'la-joie-dogum-gunu-paketi-kiz-cocuk': 629000,
  'gokkusagi-ucan-balon': 79000
};
const bestsellers = ['base-cheesecake', 'san-sebastian-magnum', 'tiramisu', 'magnolia-vin-klasik-kalp-balon'];
const newArrivals = ['waffle-taco', 'seni-cok-seviyorum', 'kalpli-ucan-balon-kirmizi', 'pelus-panda'];

export function demoMerchandisingEnabled(products: readonly Product[]): boolean {
  if (process.env.NODE_ENV !== 'development' || process.env.MERCH_DEMO === 'off') return false;
  return !products.some(p => p.compareAtPrice || p.bestsellerRank != null);
}

export function withDemoMerchandising(products: readonly Product[], now = Date.now()): readonly Product[] {
  if (!demoMerchandisingEnabled(products)) return products;
  return products.map(product => {
    const was = discounts[product.slug], rank = bestsellers.indexOf(product.slug), fresh = newArrivals.indexOf(product.slug);
    return {
      ...product,
      compareAtPrice: product.price !== null && was > product.price ? was : product.compareAtPrice ?? null,
      bestsellerRank: rank >= 0 ? rank + 1 : product.bestsellerRank ?? null,
      // Newest first in the order listed, a few days apart, so "En yeniler" has a visible order too.
      ...(fresh >= 0 ? {isNew: true, createdAt: new Date(now - (fresh + 1) * 2 * 86_400_000).toISOString()} : {})
    };
  });
}
