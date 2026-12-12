import type {Product} from './catalog';
import {menuCategories} from './menu-categories';

type Merch = Pick<Product, 'price' | 'compareAtPrice' | 'bestsellerRank' | 'createdAt' | 'isNew'>;

/** How many top-ranked products carry the "best seller" label. */
export const BESTSELLER_LABELS = 4;
/** Products added within this many days are labelled "new". */
export const NEW_DAYS = 30;

export const sortOrders = ['featured', 'bestsellers', 'priceAsc', 'priceDesc', 'newest', 'discount'] as const;
export type SortOrder = typeof sortOrders[number];

/** Whole-number discount, e.g. 13 for 1.493 → 1.299. Zero when there is no real discount. */
export function discountPercent(product: Merch): number {
  const {price, compareAtPrice} = product;
  if (price === null || !compareAtPrice || compareAtPrice <= price) return 0;
  return Math.max(1, Math.round((compareAtPrice - price) / compareAtPrice * 100));
}

export function isBestseller(product: Merch): boolean {
  return product.bestsellerRank != null && product.bestsellerRank <= BESTSELLER_LABELS;
}

export function isRecent(createdAt: string | undefined, now: number): boolean {
  const time = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(time) && now - time >= 0 && now - time < NEW_DAYS * 86_400_000;
}

export type Badge = {kind: 'discount'; percent: number} | {kind: 'bestseller'} | {kind: 'new'};

/** At most two labels per card, most useful first: discount, best seller, new. */
export function productBadges(product: Merch): Badge[] {
  const badges: Badge[] = [];
  const percent = discountPercent(product);
  if (percent > 0) badges.push({kind: 'discount', percent});
  if (isBestseller(product)) badges.push({kind: 'bestseller'});
  if (product.isNew) badges.push({kind: 'new'});
  return badges.slice(0, 2);
}

/**
 * What the collection lists for a category (`?category=`) and an occasion (`?occasion=`): a product's own categories
 * when the panel set them, otherwise the menu's list; sweets (`douceurs`) are standard products only.
 */
export function filterCatalogue<T extends Pick<Product, 'id' | 'kind' | 'occasion' | 'categoryIds'>>(list: readonly T[], category: string, occasion: string): T[] {
  const selected = menuCategories.find(item => item.id === category);
  return list.filter(product => (!selected || (product.categoryIds?.includes(selected.id) ?? selected.productIds.includes(product.id))) && (category !== 'douceurs' || product.kind === 'standard') && (!occasion || product.occasion === occasion));
}

/** Returns a sorted copy. Products without a price always go last; ties keep the shop's own order. */
export function sortProducts<T extends Merch>(list: readonly T[], order: SortOrder): T[] {
  const indexed = list.map((product, index) => ({product, index}));
  const last = Number.MAX_SAFE_INTEGER;
  const key = (p: T): number[] => {
    const unpriced = p.price === null ? 1 : 0;
    switch (order) {
      case 'bestsellers': return [unpriced, p.bestsellerRank ?? last];
      case 'priceAsc': return [unpriced, p.price ?? 0];
      case 'priceDesc': return [unpriced, -(p.price ?? 0)];
      case 'newest': {const time = p.createdAt ? Date.parse(p.createdAt) : NaN; return [unpriced, Number.isFinite(time) ? -time : last];}
      case 'discount': return [unpriced, -discountPercent(p), p.price ?? 0];
      default: return [unpriced];
    }
  };
  return indexed.sort((a, b) => {
    const x = key(a.product), y = key(b.product);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return a.index - b.index;
  }).map(entry => entry.product);
}
