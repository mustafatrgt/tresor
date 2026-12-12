import {orderStatuses} from './order-display';
export type TrackedOrder={reference:string;status:string;paymentStatus:string;total:number;isTest:boolean;method:string;createdAt:string;preferredDate:string|null;preferredWindow?:string|null;items:{name:string;quantity:number;image?:string|null}[]};
export function trackingCredentials(reference:string,code:string){return /^(TEST-|#)\d{1,15}$/.test(reference)&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(code);}
export function isTrackedOrder(data:unknown):data is TrackedOrder{
 if(!data||typeof data!=='object')return false;
 const d=data as TrackedOrder;
 return typeof d.reference==='string'&&orderStatuses.includes(d.status as typeof orderStatuses[number])&&['unpaid','paid','partially_refunded','refunded'].includes(d.paymentStatus)&&Number.isFinite(d.total)&&typeof d.isTest==='boolean'&&['delivery','pickup'].includes(d.method)&&typeof d.createdAt==='string'&&Number.isFinite(Date.parse(d.createdAt))&&(d.preferredDate===null||typeof d.preferredDate==='string')&&(d.preferredWindow==null||typeof d.preferredWindow==='string')&&Array.isArray(d.items)&&d.items.length<=50&&d.items.every(i=>typeof i?.name==='string'&&Number.isInteger(i.quantity)&&i.quantity>0);
}
