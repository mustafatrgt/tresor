import type {Product} from './catalog';

/**
 * A set is a main product sold with add-ons (plush toy, balloon, candle…) for one lower price.
 * In the bag a set is a single line whose product id is `set:<set id>`; the order action turns it
 * back into the main product plus the set id before the database prices it again.
 */
export type ProductSet = {
  soldOut?: boolean;
  id: string; productId: string; name: {tr: string; en: string}; price: number; featured: boolean;
  items: readonly {addonId: string; quantity: number}[];
};

const PREFIX = 'set:';
export const setCartId = (setId: string) => PREFIX + setId;
export const setIdOf = (cartProductId: string) => cartProductId.startsWith(PREFIX) ? cartProductId.slice(PREFIX.length) : null;

/** What the main product and its add-ons cost when bought one by one; null if a price is missing. */
export function setPartsTotal(set: ProductSet, catalogue: readonly Product[]) {
  const main = catalogue.find(p => p.id === set.productId);
  if (main?.price == null) return null;
  let total = main.price;
  for (const item of set.items) {
    const addon = catalogue.find(p => p.id === item.addonId);
    if (addon?.price == null) return null;
    total += addon.price * item.quantity;
  }
  return total;
}

/** The bag's view of a set: priced like a product, with the parts' total as its "was" price. */
export function setAsProduct(set: ProductSet, catalogue: readonly Product[]): Product | null {
  const main = catalogue.find(p => p.id === set.productId), parts = setPartsTotal(set, catalogue);
  if (!main || parts === null) return null;
  return {...main, mainProductId:main.mainProductId??main.id, soldOut: main.soldOut || set.soldOut, id: setCartId(set.id), price: set.price, compareAtPrice: parts > set.price ? parts : null, bestsellerRank: null, isNew: false};
}

export function setSaving(set: ProductSet, catalogue: readonly Product[]) {
  const parts = setPartsTotal(set, catalogue);
  return parts !== null && parts > set.price ? {amount: parts - set.price, percent: Math.round((1 - set.price / parts) * 100), parts} : null;
}
