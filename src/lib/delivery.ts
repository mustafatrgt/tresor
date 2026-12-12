export type DeliveryArea={id:string;city:string;district:string;neighborhood:string};
export type DeliverySelection={city:string;district:string;areaId:string;fulfillment?:'pickup'|'delivery'};
export const DELIVERY_KEY='tresor-delivery-v1';
export function deliverySelection(raw:string|null,areas:readonly DeliveryArea[]):DeliverySelection {
 const empty={city:areas[0]?.city??'',district:'',areaId:''};
 try {
  const data:unknown=JSON.parse(raw??'null');
  if(!data||typeof data!=='object')return empty;
  const value=data as DeliverySelection,area=areas.find(a=>a.id===value.areaId);
  const mode=value.fulfillment==='pickup'?{fulfillment:'pickup' as const}:{};
  if(area)return {city:area.city,district:area.district,areaId:area.id,...mode};
  if(value.fulfillment==='pickup')return {...empty,...mode};
  if(value.areaId===''&&areas.some(a=>a.city===value.city)){const district=areas.some(a=>a.city===value.city&&a.district===value.district)?value.district:'';return {city:value.city,district,areaId:''};}
  return empty;
 } catch {return empty;}
}

export type DeliveryAddress={street:string;buildingNo:string;floor:string;apartmentNo:string};
export const emptyDeliveryAddress:DeliveryAddress={street:'',buildingNo:'',floor:'',apartmentNo:''};
export function validStreet(street:string){return street.trim().length>=2&&street.trim().length<=400;}

// One fixed discount per order; never let a small basket become negative.
/** Taken off the bag total when the order is collected from the shop (kuruş). */
export const PICKUP_DISCOUNT=10000;
export function pickupDiscount(subtotal:number,pickup:boolean){return pickup?Math.min(PICKUP_DISCOUNT,Math.max(0,subtotal)):0;}
export function payableTotal(subtotal:number,pickup:boolean){return subtotal-pickupDiscount(subtotal,pickup);}
