import type {Product} from './catalog';
import type {CartItem} from '@/types/shop';

export const maxBoxes=5;
// 20 crops + JSON must fit the 3.6 MB checkout budget, including base64.
export const maxCropChars=175000;

type Line=Pick<CartItem,'productId'|'quantity'> & {key?:string};
function units(id:string,bag:readonly Product[]){
 const product=bag.find(p=>p.id===id);
 return product?.dessertCounts??{[product?.mainProductId??id]:1};
}
export function remainingBoxes(id:string,items:readonly Line[],bag:readonly Product[],except?:string){
 if(bag.find(p=>p.id===id)?.kind==='addon')return 20;
 const required=units(id,bag);
 const left=new Map(Object.keys(required).map(key=>[key,maxBoxes]));
 for(const item of items){
  if(except&&item.key===except)continue;
  for(const [key,count] of Object.entries(units(item.productId,bag))){
   if(left.has(key))left.set(key,left.get(key)!-count*item.quantity);
  }
 }
 return Math.max(0,Math.min(...Object.entries(required).map(([key,count])=>Math.floor(left.get(key)!/count))));
}
export function exceedsLimit(items:readonly Line[],bag:readonly Product[]){
 const totals=new Map<string,number>();
 for(const line of items){
  if(bag.find(p=>p.id===line.productId)?.kind==='addon')continue;
  for(const [id,count] of Object.entries(units(line.productId,bag))){
   const total=(totals.get(id)??0)+count*line.quantity;
   if(total>maxBoxes)return true;
   totals.set(id,total);
  }
 }
 return false;
}
