import {occasions,purchasable,type Product,type Occasion} from './catalog';
import type {CartItem} from '@/types/shop';
export function isPersonalizationExtra(product:Product){return purchasable(product)&&!product.id.startsWith('set:')&&(product.kind==='addon'||['ucan-balon','pelus-oyuncak','cicekler'].some(id=>product.categoryIds?.includes(id)));}
export function personalizationPlan(catalogue:readonly Product[],baseId:string,extraIds:string[],occasion:Occasion,message:string){
 const base=catalogue.find(product=>product.id===baseId&&product.kind==='standard'&&purchasable(product));
 if(!base||!occasions.includes(occasion)||message.length>120||extraIds.length>20||new Set(extraIds).size!==extraIds.length)return null;
 const extras=extraIds.map(id=>catalogue.find(product=>product.id===id&&id!==baseId&&isPersonalizationExtra(product)));
 if(extras.some(product=>!product))return null;
 const products=[base,...extras as Product[]];
 const items:Omit<CartItem,'key'>[]=products.map((product,index)=>({productId:product.id,quantity:1,message:index===0?message:'',occasion}));
 return {base,products,items,total:products.reduce((sum,product)=>sum+product.price!,0)};
}
