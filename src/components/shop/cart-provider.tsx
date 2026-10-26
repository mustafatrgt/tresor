'use client';
import {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {CART_KEY, parseCart} from '@/lib/cart';
import type {CartItem} from '@/types/shop';
const Context = createContext<{items: CartItem[]; ready: boolean; add: (item: Omit<CartItem, 'key'>) => void; update: (key: string, quantity: number) => void; remove: (key: string) => void; clear: () => void} | null>(null);
export function CartProvider({children}: {children: React.ReactNode}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const t = useTranslations('Cart');
  useEffect(() => {
    const initialize = () => {
      try { setItems(parseCart(localStorage.getItem(CART_KEY))); } catch { setStorageError(true); }
      setReady(true);
    };
    initialize();
    const sync = (event: StorageEvent) => { if (event.key === CART_KEY) setItems(parseCart(event.newValue)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const commit = useCallback((transform: (old: CartItem[]) => CartItem[]) => {
    setItems(old => {
      const next = transform(old);
      try { localStorage.setItem(CART_KEY, JSON.stringify(next)); } catch { queueMicrotask(() => setStorageError(true)); }
      return next;
    });
  }, []);
  const add = (item: Omit<CartItem, 'key'>) => commit(old => {
    const key = JSON.stringify([item.productId, item.message, item.config ?? null]);
    const existing = old.find(i => i.key === key);
    return existing ? old.map(i => i.key === key ? {...i, quantity: Math.min(20, i.quantity + item.quantity)} : i) : [...old, {...item, key}];
  });
  return <Context.Provider value={{items, ready, add, clear: () => commit(() => []), update: (key, quantity) => commit(old => old.map(i => i.key === key ? {...i, quantity: Math.min(20, Math.max(1, quantity))} : i)), remove: key => commit(old => old.filter(i => i.key !== key))}}>{children}{storageError && <p className="storage-note" role="status">{t('storageError')}</p>}</Context.Provider>;
}
export function useCart() { const value = useContext(Context); if (!value) throw new Error('CartProvider is required'); return value; }
