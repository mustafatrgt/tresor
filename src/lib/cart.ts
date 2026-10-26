import {configImage, configPrice, products, purchasable, validConfig} from './catalog';
import type {CartItem} from '@/types/shop';
export const CART_KEY = 'tresor-bag-v1';
export function itemPrice(item: CartItem) { return item.config ? configPrice(item.config) : products.find(p => p.id === item.productId)?.price ?? 0; }
export function itemImage(item: CartItem) { return item.config ? configImage(item.config) : products.find(p => p.id === item.productId)?.image ?? 'logo.webp'; }
export function cartTotal(items: CartItem[]) { return items.reduce((sum, item) => sum + itemPrice(item) * item.quantity, 0); }
export function parseCart(raw: string | null): CartItem[] {
  try {
    const data: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(data)) return [];
    return data.slice(0, 50).filter((i): i is CartItem => Boolean(i && typeof i === 'object' && typeof i.key === 'string' && typeof i.message === 'string' && i.message.length <= 120 && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 20 && (i.productId === 'custom' ? validConfig(i.config) : !i.config && products.some(p => p.id === i.productId && purchasable(p)))));
  } catch { return []; }
}
