'use client';
import {createContext,useContext,useState,useSyncExternalStore} from 'react';
import {DELIVERY_KEY,deliverySelection,emptyDeliveryAddress,validStreet,type DeliveryAddress,type DeliveryArea,type DeliverySelection} from '@/lib/delivery';
const Context=createContext<{areas:readonly DeliveryArea[];selection:DeliverySelection;area:DeliveryArea|null;ready:boolean;pickup:boolean;setPickup:(value:boolean)=>void;complete:boolean;address:DeliveryAddress;setAddress:(value:DeliveryAddress,areaId?:string)=>void;choose:(value:DeliverySelection)=>void}|null>(null);
const changeEvent='tresor-delivery-change';
let memoryValue:string|null|undefined;
function snapshot(){if(memoryValue!==undefined)return memoryValue;try{return localStorage.getItem(DELIVERY_KEY);}catch{return null;}}
function subscribe(callback:()=>void){
 const storage=(event:StorageEvent)=>{if(event.key===DELIVERY_KEY||event.key===null){memoryValue=undefined;callback();}};
 window.addEventListener('storage',storage);window.addEventListener(changeEvent,callback);
 return()=>{window.removeEventListener('storage',storage);window.removeEventListener(changeEvent,callback);};
}
const serverSnapshot=()=>null,hydrated=()=>true,notHydrated=()=>false;
export function DeliveryProvider({areas,children}:{areas:readonly DeliveryArea[];children:React.ReactNode}) {
 const raw=useSyncExternalStore(subscribe,snapshot,serverSnapshot),ready=useSyncExternalStore(subscribe,hydrated,notHydrated);
 const selection=deliverySelection(raw,areas);
 const [draft,setDraft]=useState({areaId:'',value:emptyDeliveryAddress});
 const address=draft.areaId===selection.areaId?draft.value:emptyDeliveryAddress;
 const setAddress=(value:DeliveryAddress,areaId=selection.areaId)=>setDraft({areaId,value});
 const choose=(value:DeliverySelection)=>{if(value.areaId!==selection.areaId)setDraft({areaId:value.areaId,value:emptyDeliveryAddress});memoryValue=JSON.stringify(value);try{localStorage.setItem(DELIVERY_KEY,memoryValue);}catch{/* Keep the selection in memory when storage is unavailable. */}window.dispatchEvent(new Event(changeEvent));};
 const area=areas.find(a=>a.id===selection.areaId&&a.city===selection.city&&a.district===selection.district)??null;
 const pickup=selection.fulfillment==='pickup',complete=ready&&(pickup||Boolean(area&&validStreet(address.street)));
 const setPickup=(value:boolean)=>choose({...selection,fulfillment:value?'pickup':'delivery'});
 return <Context.Provider value={{areas,selection,area,ready,choose,address,setAddress,pickup,setPickup,complete}}>{children}</Context.Provider>;
}
export function useDelivery(){const context=useContext(Context);if(!context)throw new Error('DeliveryProvider is required');return context;}
