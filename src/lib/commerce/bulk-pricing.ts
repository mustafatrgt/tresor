/**
 * Price changes applied to several products at once from the panel. Amounts are in kuruş; every new price is rounded
 * to whole lira, as the shop's prices are. A result is null when it would leave a product without a sensible price.
 */
export type Priced = {price: number; compareAt: number | null};
export const MAX_PRICE = 999_999_900;

const lira = (cents: number) => Math.round(cents / 100) * 100;
/** The "was" price only counts while it is above the selling price. */
const was = ({price, compareAt}: Priced) => compareAt !== null && compareAt > price ? compareAt : null;

/** Raises or lowers by a percentage (0–100) or a lira amount; a "was" price at or below the new price is dropped. */
export function adjustPrice(item: Priced, mode: 'percent' | 'amount', direction: 'up' | 'down', value: number): Priced | null {
  if (!Number.isFinite(value) || value <= 0 || (mode === 'percent' && value > (direction === 'down' ? 90 : 500))) return null;
  const change = mode === 'percent' ? item.price * value / 100 : value * 100;
  const price = lira(item.price + (direction === 'up' ? change : -change));
  if (price < 100 || price > MAX_PRICE) return null;
  const compareAt = was(item);
  return {price, compareAt: compareAt !== null && compareAt > price ? compareAt : null};
}

/**
 * A campaign: the current price becomes the struck-through "was" price and the product sells for `percent` less.
 * A product already on offer keeps its "was" price as the base, so campaigns never stack.
 */
export function applyDiscount(item: Priced, percent: number): Priced | null {
  if (!Number.isFinite(percent) || percent < 1 || percent > 90) return null;
  const base = was(item) ?? item.price, price = lira(base * (1 - percent / 100));
  if (price < 100 || price >= base) return null;
  return {price, compareAt: base};
}

/** Ends an offer: the product goes back to its "was" price. Products not on offer only lose a stale "was" price. */
export function removeDiscount(item: Priced): Priced {
  return {price: was(item) ?? item.price, compareAt: null};
}
