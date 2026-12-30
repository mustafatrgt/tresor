'use client';
import {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {usePathname} from '@/i18n/navigation';
import {useToast} from '@/components/ui/toast-provider';
import type {Product} from '@/lib/catalog';
import {readPhotos,removePhotos,purgeExpiredPhotos} from '@/lib/cart-photos';
import {remainingBoxes,exceedsLimit} from '@/lib/box-limits';
import {CART_KEY, parseCart} from '@/lib/cart';
import type {AppliedCoupon, CartItem} from '@/types/shop';
import {trackEvent} from '@/components/analytics-beacon';
import {clearOrderSource, stampOrderSource} from '@/lib/order-source';
type DrawerMode = 'closed' | 'open';
type AddOptions = {notify?: boolean; product?: string};
const COUPON_KEY = 'tresor-coupon-v1';
type Personalization = Pick<CartItem,'message'|'noteLayout'|'photoKey'>;
const Context = createContext<{personalize:(item:CartItem,changes:Personalization,one:boolean)=>void;whatsapp?:string|null;overLimit:boolean;continueWithoutPhotos:(key:string)=>void;photoPreviews:Record<string,(string|null)[]>;photoStatus:Record<string,number>;photosReady:boolean;live:boolean; catalogue: readonly Product[]; bag: readonly Product[]; coupon: AppliedCoupon | null; setCoupon: (coupon: AppliedCoupon | null) => void; items: CartItem[]; ready: boolean; add: (item: Omit<CartItem, 'key'>, options?: AddOptions) => void; drawer: DrawerMode; openDrawer: () => void; closeDrawer: () => void; update: (key: string, quantity: number) => void; remove: (key: string) => void; clear: () => void} | null>(null);
/** `catalogue` is what the shop lists; `bag` also holds add-ons and sets, which can be bought but are not listed. */
export function CartProvider({children,catalogue,bag,live,whatsapp}: {whatsapp?:string|null;live:boolean;children: React.ReactNode;catalogue:readonly Product[];bag:readonly Product[]}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCouponState] = useState<AppliedCoupon | null>(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  // The mini bag opens from the header icon or from the "added" notification, without leaving the page.
  // It is tied to the page it was opened on, so back/forward navigation never leaves it open elsewhere.
  const pathname = usePathname();
  const [drawerState, setDrawerState] = useState<{mode: DrawerMode; path: string}>({mode: 'closed', path: ''});
  const drawer: DrawerMode = drawerState.path === pathname ? drawerState.mode : 'closed';
  const setDrawer = (mode: DrawerMode) => setDrawerState({mode, path: pathname});
  const t = useTranslations('Cart'); const toast = useTranslations('Toast'); const productText = useTranslations('Products');
  const {notify} = useToast();
  useEffect(() => {
    const initialize = () => {
      try { setItems(parseCart(localStorage.getItem(CART_KEY),bag)); } catch { setStorageError(true); }
      try { const saved: unknown = JSON.parse(sessionStorage.getItem(COUPON_KEY) ?? 'null'); if (saved && typeof saved === 'object' && 'code' in saved && typeof saved.code === 'string') setCouponState(saved as AppliedCoupon); } catch {}
      setReady(true);
    };
    initialize();
    const sync = (event: StorageEvent) => { if (event.key === CART_KEY) setItems(parseCart(event.newValue,bag)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [bag]);
  const [previews,setPreviews]=useState<Record<string,(string|null)[]>>({});
  const photoKeys=JSON.stringify(items.flatMap(item=>item.photoKey?[item.photoKey]:[]));
  const photoPreviews=Object.fromEntries(items.flatMap(({photoKey})=>
    photoKey&&previews[photoKey]?[[photoKey,previews[photoKey]] as const]:[]));
  const photoStatus=Object.fromEntries(Object.entries(photoPreviews).map(([key,images])=>[key,images.filter(Boolean).length]));
  const photosReady=items.every(item=>!item.photoKey||photoStatus[item.photoKey]>0);
  useEffect(()=>{void purgeExpiredPhotos()},[]);
  useEffect(()=>{
    const keys:string[]=JSON.parse(photoKeys);

    let revision=0;
    const verify=async()=>{
      const check=++revision;
      const entries=await Promise.all(keys.map(async key=>{
        const raw=await readPhotos(key);
        return [key,raw?JSON.parse(raw) as (string|null)[]:[]] as const;
      }));
      if(revision===check)setPreviews(Object.fromEntries(entries));
    };
    const migrated=(e:StorageEvent)=>{if(e.key==='tresor-photo-upgrade')void verify()};
    void verify();
    window.addEventListener('storage',migrated);
    window.addEventListener('focus',verify);
    return ()=>{revision++;window.removeEventListener('storage',migrated);window.removeEventListener('focus',verify)};
  },[photoKeys]);
  const setCoupon = useCallback((next: AppliedCoupon | null) => {
    setCouponState(next);
    try { if (next) sessionStorage.setItem(COUPON_KEY, JSON.stringify(next)); else sessionStorage.removeItem(COUPON_KEY); } catch {}
  }, []);
  const commit = useCallback((transform: (old: CartItem[]) => CartItem[]) => {
    setItems(old => {
      const next = transform(old);
      if (!next.length) clearOrderSource();
      try { localStorage.setItem(CART_KEY, JSON.stringify(next)); } catch { queueMicrotask(() => setStorageError(true)); }
      return next;
    });
  }, []);
  const add = (item: Omit<CartItem, 'key'>, options: AddOptions = {}) => {
    if (bag.some(p=>p.id===item.productId && p.soldOut)) return;
    commit(old => {
    if(item.quantity>remainingBoxes(item.productId,old,bag))return old;
    const key = item.photoKey ?? JSON.stringify(item.occasion?[item.productId,item.message,null,item.occasion]:[item.productId,item.message,null]);
    const existing = old.find(i => i.key === key);
    return existing ? old.map(i => i.key === key ? {...i, quantity: Math.min(20, i.quantity + item.quantity)} : i) : [...old, {...item, key}];
  });
    stampOrderSource();
    trackEvent('cart', {product: options.product ?? (item.productId.startsWith('set:') ? undefined : item.productId)});
    if (options.notify !== false) notify({key: 'cart', title: toast('added'), detail: productText.raw(`${item.productId}.name`), action: {kind: 'bag'}});
  };
  const continueWithoutPhotos=(key:string)=>{
    if(photoStatus[key]!==0)return;
    commit(old=>old.map(item=>item.photoKey===key?{...item,photoKey:undefined}:item));
    void removePhotos(key);
  };
  function personalize(item:CartItem, changes:Personalization, one:boolean){
    // Read again after the async photo write so a stale editor cannot overwrite another tab.
    const current=parseCart(localStorage.getItem(CART_KEY),bag);
    const index=current.findIndex(row=>row.key===item.key);
    if(index<0||JSON.stringify(current[index])!==JSON.stringify(item))throw Error('Cart changed');
    const split=one&&item.quantity>1;
    if(split&&current.length>=50)throw Error('Cart full');
    const edited={...item,...changes,key:changes.photoKey??'edited-'+crypto.randomUUID(),quantity:split?1:item.quantity};
    current.splice(index,1,edited);
    if(split)current.splice(index+1,0,{...item,quantity:item.quantity-1});
    localStorage.setItem(CART_KEY,JSON.stringify(current));
    setItems(current);
    if(item.photoKey&&!current.some(row=>row.photoKey===item.photoKey))void removePhotos(item.photoKey);
  }
  return <Context.Provider value={{personalize,whatsapp,overLimit:exceedsLimit(items,bag),continueWithoutPhotos,photoPreviews,photoStatus,photosReady,live, catalogue, bag, coupon, setCoupon, items, ready, add, drawer, openDrawer: () => setDrawer('open'), closeDrawer: () => setDrawer('closed'), clear: () => {for(const item of items)if(item.photoKey)void removePhotos(item.photoKey);commit(() => [])}, update: (key, quantity) => commit(old => old.map(i => i.key === key && (quantity<i.quantity||quantity<=remainingBoxes(i.productId,old,bag,key)) ? {...i, quantity: Math.min(20, Math.max(1, quantity))} : i)), remove: key => {if(key.startsWith('palais-'))void removePhotos(key);commit(old => old.filter(i => i.key !== key))}}}>{children}{storageError && <p className="storage-note" role="status">{t('storageError')}</p>}</Context.Provider>;
}
export function useCart() { const value = useContext(Context); if (!value) throw new Error('CartProvider is required'); return value; }
