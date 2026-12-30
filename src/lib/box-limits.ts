import type {Product} from './catalog';
import type {CartItem} from '@/types/shop';

export const maxBoxes=5;
// 20 crops + JSON must fit the 3.6 MB checkout budget, including base64.
export const maxCropChars=175000;

type Line=Pick<CartItem,'productId'|'quantity'> & {key?:string};
export function remainingBoxes(id:string,items:readonly Line[],bag:readonly Product[],except?:string){
 const product=bag.find(p=>p.id===id);
 if(product?.kind==='addon')return 20;
 const main=product?.mainProductId??id;
 let left=maxBoxes;
 for(const item of items){
  if(except&&item.key===except)continue;
  if((bag.find(p=>p.id===item.productId)?.mainProductId??item.productId)===main)left-=item.quantity;
 }
 return Math.max(0,left);
}
export function exceedsLimit(items:readonly Line[],bag:readonly Product[]){
 return items.some(line=>line.quantity>remainingBoxes(line.productId,items,bag,line.key));
}
