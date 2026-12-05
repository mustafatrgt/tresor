'use client';
import {createContext,useContext,useSyncExternalStore} from 'react';
import {useTranslations} from 'next-intl';
import type {Product} from '@/lib/catalog';
import {FAVORITES_KEY,parseProductIds} from '@/lib/product-lists';
import {Icon} from '@/components/ui';
import {useToast} from '@/components/ui/toast-provider';

// Favourites are kept on this device (localStorage) so guests can use them too.
const changeEvent='tresor-favorites-change';
let memoryValue:string|null|undefined;
function snapshot(){if(memoryValue!==undefined)return memoryValue;try{return localStorage.getItem(FAVORITES_KEY);}catch{return null;}}
function subscribe(callback:()=>void){
 const storage=(event:StorageEvent)=>{if(event.key===FAVORITES_KEY||event.key===null){memoryValue=undefined;callback();}};
 window.addEventListener('storage',storage);window.addEventListener(changeEvent,callback);
 return()=>{window.removeEventListener('storage',storage);window.removeEventListener(changeEvent,callback);};
}
const serverSnapshot=()=>null,hydrated=()=>true,notHydrated=()=>false;
const Context=createContext<{ids:string[];ready:boolean;has:(id:string)=>boolean;toggle:(id:string)=>void}|null>(null);
export function FavoritesProvider({catalogue,children}:{catalogue:readonly Product[];children:React.ReactNode}){
 const raw=useSyncExternalStore(subscribe,snapshot,serverSnapshot),ready=useSyncExternalStore(subscribe,hydrated,notHydrated);
 const ids=parseProductIds(raw,catalogue);
 const toggle=(id:string)=>{
  const next=ids.includes(id)?ids.filter(x=>x!==id):[id,...ids];
  memoryValue=JSON.stringify(next);
  try{localStorage.setItem(FAVORITES_KEY,memoryValue);}catch{/* Keep favourites in memory when storage is unavailable. */}
  window.dispatchEvent(new Event(changeEvent));
 };
 return <Context.Provider value={{ids,ready,has:id=>ids.includes(id),toggle}}>{children}</Context.Provider>;
}
export function useFavorites(){const context=useContext(Context);if(!context)throw new Error('FavoritesProvider is required');return context;}

export function FavoriteButton({productId,name,withLabel=false}:{productId:string;name:string;withLabel?:boolean}){
 const {has,toggle,ready}=useFavorites(),t=useTranslations('Favorites'),toast=useTranslations('Toast'),{notify}=useToast();
 const active=ready&&has(productId);
 const change=()=>{toggle(productId);notify(active?{key:'favorite',title:toast('favoriteRemoved'),detail:name}:{key:'favorite',title:toast('favoriteAdded'),detail:name,action:{kind:'link',href:'/favorilerim'}});};
 return <button type="button" className={withLabel?'text-link favorite-text':'card-icon-button favorite-button'} aria-pressed={withLabel?undefined:active} aria-label={withLabel?undefined:t('toggle',{name})} disabled={!ready} onClick={change}><Icon name="heart" fill={active?'currentColor':'none'} width={withLabel?16:20} height={withLabel?16:20}/>{withLabel&&t(active?'savedLabel':'saveLabel')}</button>;
}
