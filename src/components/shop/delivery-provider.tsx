'use client';
import {createContext,useContext,useSyncExternalStore} from 'react';
import {deliveryQuote,quoteFee,validLatLng,type DeliveryQuote,type DistancePricing,type LatLng} from '@/lib/delivery-fee';
import {DELIVERY_KEY,deliverySelection,emptyDeliveryAddress,validStreet,type DeliveryAddress,type DeliveryArea,type DeliverySelection} from '@/lib/delivery';
const Context=createContext<{areas:readonly DeliveryArea[];discount:number;selection:DeliverySelection;area:DeliveryArea|null;ready:boolean;pickup:boolean;setPickup:(value:boolean)=>void;complete:boolean;address:DeliveryAddress;setAddress:(value:DeliveryAddress,areaId?:string)=>void;choose:(value:DeliverySelection)=>void;pricing:DistancePricing;location:LatLng|null;setLocation:(value:LatLng|null)=>void;quote:DeliveryQuote;fee:number}|null>(null);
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
function storedAddress(raw:string|null):{areaId:string;value:DeliveryAddress;location:LatLng|null}{
 try{
  const parsed=JSON.parse(raw??'null');
  const field=(key:keyof DeliveryAddress)=>typeof parsed?.value?.[key]==='string'?parsed.value[key].slice(0,400):'';
  if(parsed&&typeof parsed.areaId==='string')return {areaId:parsed.areaId,value:{street:field('street'),buildingNo:field('buildingNo'),floor:field('floor'),apartmentNo:field('apartmentNo')},location:validLatLng(parsed.location)?{lat:parsed.location.lat,lng:parsed.location.lng}:null};
 }catch{/* A corrupt entry is treated as no saved address. */}
 return {areaId:'',value:emptyDeliveryAddress,location:null};
}
// The map pin is kept with the street, for the same neighbourhood only.
function saveAddress(areaId:string,value:DeliveryAddress,location:LatLng|null=null){
 addressMemory=JSON.stringify({areaId,value,location});
 try{sessionStorage.setItem(ADDRESS_KEY,addressMemory);}catch{/* Keep the address in memory when storage is unavailable. */}
}
const serverSnapshot=()=>null,hydrated=()=>true,notHydrated=()=>false;
/** `discount`: the pickup discount in kuruş, from the shop settings (0 = none). `pricing`: the distance fee settings. */
export function DeliveryProvider({areas,discount,pricing,children}:{areas:readonly DeliveryArea[];discount:number;pricing:DistancePricing;children:React.ReactNode}) {
 const raw=useSyncExternalStore(subscribe,snapshot,serverSnapshot),ready=useSyncExternalStore(subscribe,hydrated,notHydrated);
 const selection=deliverySelection(raw,areas);
 const draft=storedAddress(useSyncExternalStore(subscribe,addressSnapshot,serverSnapshot));
 const same=draft.areaId===selection.areaId,address=same?draft.value:emptyDeliveryAddress,location=same?draft.location:null;
 const setAddress=(value:DeliveryAddress,areaId=selection.areaId)=>{saveAddress(areaId,value,areaId===selection.areaId?location:null);window.dispatchEvent(new Event(changeEvent));};
 const setLocation=(value:LatLng|null)=>{saveAddress(selection.areaId,address,value);window.dispatchEvent(new Event(changeEvent));};
 const choose=(value:DeliverySelection)=>{if(value.areaId!==selection.areaId)saveAddress(value.areaId,emptyDeliveryAddress);memoryValue=JSON.stringify(value);try{localStorage.setItem(DELIVERY_KEY,memoryValue);}catch{/* Keep the selection in memory when storage is unavailable. */}window.dispatchEvent(new Event(changeEvent));};
 const area=areas.find(a=>a.id===selection.areaId&&a.city===selection.city&&a.district===selection.district)??null;
 const pickup=selection.fulfillment==='pickup',quote=deliveryQuote(pricing,location),fee=quoteFee(quote,pickup);
 // With the shop's location set, a delivery needs a pin within reach; without it, deliveries stay free as before.
 const complete=ready&&(pickup||Boolean(area&&validStreet(address.street)&&(quote.status==='ok'||quote.status==='unconfigured')));
 const setPickup=(value:boolean)=>choose({...selection,fulfillment:value?'pickup':'delivery'});
 return <Context.Provider value={{areas,discount,selection,area,ready,choose,address,setAddress,pickup,setPickup,complete,pricing,location,setLocation,quote,fee}}>{children}</Context.Provider>;
}
export function useDelivery(){const context=useContext(Context);if(!context)throw new Error('DeliveryProvider is required');return context;}
