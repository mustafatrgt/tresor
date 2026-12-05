'use client';
import {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {usePathname} from '@/i18n/navigation';
import {useToast} from '@/components/ui/toast-provider';
import type {Product} from '@/lib/catalog';
import {CART_KEY, parseCart} from '@/lib/cart';
import type {CartItem} from '@/types/shop';
type DrawerMode = 'closed' | 'open';
const Context = createContext<{catalogue: readonly Product[]; items: CartItem[]; ready: boolean; add: (item: Omit<CartItem, 'key'>) => void; drawer: DrawerMode; openDrawer: () => void; closeDrawer: () => void; update: (key: string, quantity: number) => void; remove: (key: string) => void; clear: () => void} | null>(null);
export function CartProvider({children,catalogue}: {children: React.ReactNode;catalogue:readonly Product[]}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  // The mini bag opens from the header icon or from the "added" notification, without leaving the page.
  // It is tied to the page it was opened on, so back/forward navigation never leaves it open elsewhere.
  const pathname = usePathname();
  const [drawerState, setDrawerState] = useState<{mode: DrawerMode; path: string}>({mode: 'closed', path: ''});
  const drawer: DrawerMode = drawerState.path === pathname ? drawerState.mode : 'closed';
  const setDrawer = (mode: DrawerMode) => setDrawerState({mode, path: pathname});
  const t = useTranslations('Cart'); const toast = useTranslations('Toast'); const productText = useTranslations('Products'); const builder = useTranslations('Builder');
  const {notify} = useToast();
  useEffect(() => {
    const initialize = () => {
      try { setItems(parseCart(localStorage.getItem(CART_KEY),catalogue)); } catch { setStorageError(true); }
      setReady(true);
    };
    initialize();
    const sync = (event: StorageEvent) => { if (event.key === CART_KEY) setItems(parseCart(event.newValue,catalogue)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [catalogue]);
  const commit = useCallback((transform: (old: CartItem[]) => CartItem[]) => {
    setItems(old => {
      const next = transform(old);
      try { localStorage.setItem(CART_KEY, JSON.stringify(next)); } catch { queueMicrotask(() => setStorageError(true)); }
      return next;
    });
  }, []);
  const add = (item: Omit<CartItem, 'key'>) => {commit(old => {
    const key = JSON.stringify(item.occasion?[item.productId,item.message,item.config??null,item.occasion]:[item.productId,item.message,item.config??null]);
    const existing = old.find(i => i.key === key);
    return existing ? old.map(i => i.key === key ? {...i, quantity: Math.min(20, i.quantity + item.quantity)} : i) : [...old, {...item, key}];
  });
    notify({key: 'cart', title: toast('added'), detail: item.config ? builder('custom') : productText.raw(`${item.productId}.name`), action: {kind: 'bag'}});
  };
  return <Context.Provider value={{catalogue, items, ready, add, drawer, openDrawer: () => setDrawer('open'), closeDrawer: () => setDrawer('closed'), clear: () => commit(() => []), update: (key, quantity) => commit(old => old.map(i => i.key === key ? {...i, quantity: Math.min(20, Math.max(1, quantity))} : i)), remove: key => commit(old => old.filter(i => i.key !== key))}}>{children}{storageError && <p className="storage-note" role="status">{t('storageError')}</p>}</Context.Provider>;
}
export function useCart() { const value = useContext(Context); if (!value) throw new Error('CartProvider is required'); return value; }
