'use client';
import {createContext,useContext,useSyncExternalStore} from 'react';
import {DELIVERY_KEY,deliverySelection,emptyDeliveryAddress,validStreet,type DeliveryAddress,type DeliveryArea,type DeliverySelection} from '@/lib/delivery';
const Context=createContext<{areas:readonly DeliveryArea[];discount:number;selection:DeliverySelection;area:DeliveryArea|null;ready:boolean;pickup:boolean;setPickup:(value:boolean)=>void;complete:boolean;address:DeliveryAddress;setAddress:(value:DeliveryAddress,areaId?:string)=>void;choose:(value:DeliverySelection)=>void}|null>(null);
const changeEvent='tresor-delivery-change';
let memoryValue:string|null|undefined;
function snapshot(){if(memoryValue!==undefined)return memoryValue;try{return localStorage.getItem(DELIVERY_KEY);}catch{return null;}}
function subscribe(callback:()=>void){
 const storage=(event:StorageEvent)=>{if(event.key===DELIVERY_KEY||event.key===null){memoryValue=undefined;callback();}};
 window.addEventListener('storage',storage);window.addEventListener(changeEvent,callback);
 return()=>{window.removeEventListener('storage',storage);window.removeEventListener(changeEvent,callback);};
}
// The street address stays in this tab only (sessionStorage): it survives a page refresh or a
// full navigation between product, bag and checkout, but is not kept on the device afterwards.
const ADDRESS_KEY='tresor-delivery-address-v1';
let addressMemory:string|null|undefined;
function addressSnapshot(){if(addressMemory!==undefined)return addressMemory;try{return sessionStorage.getItem(ADDRESS_KEY);}catch{return null;}}
function storedAddress(raw:string|null):{areaId:string;value:DeliveryAddress}{
 try{
  const parsed=JSON.parse(raw??'null');
  const field=(key:keyof DeliveryAddress)=>typeof parsed?.value?.[key]==='string'?parsed.value[key].slice(0,400):'';
  if(parsed&&typeof parsed.areaId==='string')return {areaId:parsed.areaId,value:{street:field('street'),buildingNo:field('buildingNo'),floor:field('floor'),apartmentNo:field('apartmentNo')}};
 }catch{/* A corrupt entry is treated as no saved address. */}
 return {areaId:'',value:emptyDeliveryAddress};
}
function saveAddress(areaId:string,value:DeliveryAddress){
 addressMemory=JSON.stringify({areaId,value});
 try{sessionStorage.setItem(ADDRESS_KEY,addressMemory);}catch{/* Keep the address in memory when storage is unavailable. */}
}
const serverSnapshot=()=>null,hydrated=()=>true,notHydrated=()=>false;
/** `discount`: the pickup discount in kuruş, from the shop settings (0 = none). */
export function DeliveryProvider({areas,discount,children}:{areas:readonly DeliveryArea[];discount:number;children:React.ReactNode}) {
 const raw=useSyncExternalStore(subscribe,snapshot,serverSnapshot),ready=useSyncExternalStore(subscribe,hydrated,notHydrated);
 const selection=deliverySelection(raw,areas);
 const draft=storedAddress(useSyncExternalStore(subscribe,addressSnapshot,serverSnapshot));
 const address=draft.areaId===selection.areaId?draft.value:emptyDeliveryAddress;
 const setAddress=(value:DeliveryAddress,areaId=selection.areaId)=>{saveAddress(areaId,value);window.dispatchEvent(new Event(changeEvent));};
 const choose=(value:DeliverySelection)=>{if(value.areaId!==selection.areaId)saveAddress(value.areaId,emptyDeliveryAddress);memoryValue=JSON.stringify(value);try{localStorage.setItem(DELIVERY_KEY,memoryValue);}catch{/* Keep the selection in memory when storage is unavailable. */}window.dispatchEvent(new Event(changeEvent));};
 const area=areas.find(a=>a.id===selection.areaId&&a.city===selection.city&&a.district===selection.district)??null;
 const pickup=selection.fulfillment==='pickup',complete=ready&&(pickup||Boolean(area&&validStreet(address.street)));
 const setPickup=(value:boolean)=>choose({...selection,fulfillment:value?'pickup':'delivery'});
 return <Context.Provider value={{areas,discount,selection,area,ready,choose,address,setAddress,pickup,setPickup,complete}}>{children}</Context.Provider>;
}
export function useDelivery(){const context=useContext(Context);if(!context)throw new Error('DeliveryProvider is required');return context;}
