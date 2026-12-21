import type {Json} from '@/types/database';
export const orderStatuses=['draft','pending_payment','confirmed','preparing','out_for_delivery','delivered','cancelled'] as const;
export function orderAddress(value:Json){
 const data=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
 const text=(key:string)=>typeof data[key]==='string'?data[key] as string:'';
 return {name:text('name'),phone:text('phone'),date:text('date'),window:text('window'),arrival:text('arrival'),city:text('city'),district:text('district'),neighborhood:text('neighborhood'),street:text('street'),buildingNo:text('buildingNo'),floor:text('floor'),apartmentNo:text('apartmentNo'),
  // The map pin and its straight-line distance from the shop, kept with orders that paid a distance fee.
  pin:typeof data.lat==='number'&&typeof data.lng==='number'?{lat:data.lat,lng:data.lng}:null,distanceKm:typeof data.distanceKm==='number'?data.distanceKm:null};
}
export function orderDate(value:string,locale:string){return new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'}).format(new Date(value));}
