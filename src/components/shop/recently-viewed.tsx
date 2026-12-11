'use client';
import {useEffect,useSyncExternalStore} from 'react';
import {useTranslations} from 'next-intl';
import {RECENT_KEY,parseProductIds,pushRecent} from '@/lib/product-lists';
import {useCart} from './cart-provider';
import {ProductCard} from './product-card';
import {ProductGrid} from './product-grid';

const changeEvent='tresor-recent-change';
function snapshot(){try{return localStorage.getItem(RECENT_KEY);}catch{return null;}}
function subscribe(callback:()=>void){window.addEventListener(changeEvent,callback);return()=>window.removeEventListener(changeEvent,callback);}
const serverSnapshot=()=>null;

/** Remembers this product on the device and shows the other products seen recently. */
export function RecentlyViewed({productId}:{productId:string}){
 const {catalogue}=useCart(),t=useTranslations('Shop');
 const ids=parseProductIds(useSyncExternalStore(subscribe,snapshot,serverSnapshot),catalogue);
 useEffect(()=>{
  try{localStorage.setItem(RECENT_KEY,JSON.stringify(pushRecent(parseProductIds(localStorage.getItem(RECENT_KEY),catalogue),productId)));}catch{return;}
  window.dispatchEvent(new Event(changeEvent));
 },[productId,catalogue]);
 const products=ids.filter(id=>id!==productId).slice(0,4).map(id=>catalogue.find(p=>p.id===id)).filter(p=>p!==undefined);
 if(!products.length)return null;
 return <section className="section" aria-labelledby="recently-viewed-title"><div className="section-heading"><h2 id="recently-viewed-title">{t('recentlyViewed')}</h2></div><ProductGrid className="related-grid">{products.map(product=><ProductCard key={product.id} product={product}/>)}</ProductGrid></section>;
}
