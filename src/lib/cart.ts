import {occasions,configImage, configPrice, products, purchasable, validConfig,type Product} from './catalog';
import type {AppliedCoupon,CartItem} from '@/types/shop';
export const CART_KEY = 'tresor-bag-v1';
export function itemPrice(item: CartItem,catalogue:readonly Product[]=products) { return item.config ? configPrice(item.config) : catalogue.find(p => p.id === item.productId)?.price ?? 0; }
export function itemImage(item: CartItem,catalogue:readonly Product[]=products) { return item.config ? configImage(item.config) : catalogue.find(p => p.id === item.productId)?.image ?? null; }
export function cartTotal(items: CartItem[],catalogue:readonly Product[]=products) { return items.reduce((sum, item) => sum + itemPrice(item,catalogue) * item.quantity, 0); }
export function parseCart(raw: string | null,catalogue:readonly Product[]=products): CartItem[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.slice(0, 50).filter((i): i is CartItem => Boolean(i && typeof i === 'object' && typeof i.key === 'string' && typeof i.message === 'string' && i.message.length <= 120 && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 20 && (i.occasion===undefined||occasions.includes(i.occasion)) && (i.productId === 'custom' ? validConfig(i.config) : !i.config && catalogue.some(p => p.id === i.productId && purchasable(p)))));
  } catch { return []; }
}
/** Same rule as the database: percent of the bag, or a fixed amount, never more than what is left to pay. */
export function couponDiscount(coupon: AppliedCoupon | null, subtotal: number, otherDiscount = 0) {
  if (!coupon || subtotal < coupon.minimum) return 0;
  const raw = coupon.kind === 'percent' ? Math.floor(subtotal * coupon.value / 100) : coupon.value;
  return Math.max(0, Math.min(raw, subtotal - otherDiscount));
}
