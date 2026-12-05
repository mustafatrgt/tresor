import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {DeliveryArea} from '@/lib/delivery';
import type {Database,Json} from '@/types/database';
import {products as localProducts,occasions,type Product} from '@/lib/catalog';
import {isRecent} from '@/lib/merchandising';
import {withDemoMerchandising} from '@/lib/merchandising-demo';
const object=(v:Json|undefined|null):Record<string,Json|undefined> => v && typeof v==='object' && !Array.isArray(v)?v:{};
export const storeCatalogue=cache(async()=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key) return {products:withDemoMerchandising(localProducts),areas:[] as DeliveryArea[],translations:[] as Database['public']['Tables']['store_product_translations']['Row'][]};
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,next:{revalidate:60,tags:['store-catalog']}})}});
 // Best-seller ranking is optional: if the merchandising migration is not applied yet, the shop simply shows no ranking.
 const ranking=client.rpc('store_bestsellers').then(result=>result.error?[]:result.data??[],()=>[]);
 const [p,t,c,m,a,r]=await Promise.all([
  client.from('store_products').select('*').eq('status','active').order('created_at'),
  client.from('store_product_translations').select('*'),
  client.from('store_product_categories').select('*'),
  client.from('store_product_media').select('*').order('position'),
  client.from('store_delivery_areas').select('id,city,district,neighborhood').eq('active',true).order('city').order('district').order('neighborhood'),
  ranking
 ]);
 const rankOf=new Map(r.map(row=>[row.product_id,row.rank])),now=Date.now();
 if(p.error||t.error||c.error||m.error||a.error) throw new Error('Store catalogue is unavailable');
 const result:Product[]=p.data.map(row=>{
  const view=object(row.presentation), media=m.data.filter(x=>x.product_id===row.id).map(x=>x.path);
  const details=object(view.details), old=localProducts.find(x=>x.id===row.id);
  const occasion=typeof view.occasion==='string' && occasions.includes(view.occasion as Product['occasion'] & string)?view.occasion as Product['occasion']:null;
  return {id:row.id,slug:row.slug,kind:row.kind==='standard'?'standard':'gift',price:row.price_cents,occasion,size:old?.size??null,
   image:media[0]??(typeof view.image==='string'?view.image:null),gallery:media.length?media:(old?.gallery??[]),
   galleryAspectRatio:typeof view.galleryAspectRatio==='string'?view.galleryAspectRatio:undefined,
   galleryFit:view.galleryFit==='backdrop'?'backdrop':undefined,
   categoryIds:c.data.filter(x=>x.product_id===row.id).map(x=>x.category_id),
   compareAtPrice:row.compare_at_price_cents??null,bestsellerRank:rankOf.get(row.id)??null,createdAt:row.created_at,isNew:isRecent(row.created_at,now),
   details:typeof details.namespace==='string'?{namespace:details.namespace,specs:Array.isArray(details.specs)?details.specs.filter((x):x is string=>typeof x==='string'):[],flavors:Array.isArray(details.flavors)?details.flavors.filter((x):x is string=>typeof x==='string'):[],candleNote:details.candleNote===true,seasonalNote:details.seasonalNote===true}:undefined};
 });
 return {products:withDemoMerchandising(result),translations:t.data,areas:a.data};
});
export async function catalogueMessages(locale:string) {
 const {products,translations}=await storeCatalogue();
 const productMessages:Record<string,Json>={}, detailMessages:Record<string,Json>={};
 for(const product of products) {
  const row=translations.find(t=>t.product_id===product.id&&t.locale===locale)??translations.find(t=>t.product_id===product.id&&t.locale==='tr');
  if(!row) continue;
  productMessages[product.id]={name:row.name,summary:row.summary,description:row.description};
  if(product.details) detailMessages[product.details.namespace]=row.details;
 }
 return {Products:productMessages,...detailMessages};
}
