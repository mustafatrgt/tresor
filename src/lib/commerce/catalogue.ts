import {readFacts} from '@/lib/commerce/product-facts';
import {readFlavors} from '@/lib/commerce/product-flavors';
import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {DeliveryArea} from '@/lib/delivery';
import type {Database,Json} from '@/types/database';
import {occasions,type Product} from '@/lib/catalog';
import {isRecent} from '@/lib/merchandising';
import {withDemoMerchandising} from '@/lib/merchandising-demo';
import {setAsProduct,setPartsTotal,setCartId,type ProductSet} from '@/lib/sets';
const object=(v:Json|undefined|null):Record<string,Json|undefined> => v && typeof v==='object' && !Array.isArray(v)?v:{};
export const storeCatalogue=cache(async()=>{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key) return {products:[] as Product[],addons:[] as Product[],sets:[] as ProductSet[],areas:[] as DeliveryArea[],translations:[] as Database['public']['Tables']['store_product_translations']['Row'][]};
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,next:{revalidate:60,tags:['store-catalog']}})}});
 // Best-seller ranking is optional: if the merchandising migration is not applied yet, the shop simply shows no ranking.
 const ranking=client.rpc('store_bestsellers').then(result=>result.error?[]:result.data??[],()=>[]);
 // Sets are optional in the same way: before their migration the shop simply has none.
 const setRows=client.from('store_product_sets').select('id,product_id,name_tr,name_en,price_cents,featured,store_product_set_items(addon_id,quantity)').eq('active',true).order('position').order('created_at').then(result=>result.error?[]:result.data??[],()=>[]);
 const availability=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,next:{revalidate:15,tags:['store-catalog']}})}});
 const [p,t,c,m,a,r,s,stock,bundles]=await Promise.all([
  client.from('store_products').select('*').eq('status','active').order('created_at'),
  client.from('store_product_translations').select('*'),
  client.from('store_product_categories').select('*'),
  client.from('store_product_media').select('*').order('position'),
  client.from('store_delivery_areas').select('id,city,district,neighborhood').eq('active',true).order('city').order('district').order('neighborhood'),
  ranking,
  setRows,availability.rpc('store_sold_out'),client.rpc('store_bundle_boxes')
 ]);
 if(stock.error && stock.error.code!=='PGRST202') console.warn('Stock availability lookup failed',stock.error.code);
 if(bundles.error)console.warn('Bundle catalogue unavailable',bundles.error.code);
 const compositions=new Map((bundles.data??[]).map(({pid,boxes})=>{
  const dessertCounts:Record<string,number>={};
  for(const [id,n] of Object.entries(object(boxes))){
   if(typeof n==='number'&&Number.isInteger(n)&&n>0)dessertCounts[id]=n;
  }
  const ids=Object.keys(dessertCounts);
  return [pid,ids.length?{dessertCounts,mainProductId:ids.length===1?ids[0]:undefined}:{}] as const;
 }));
 const unavailable=new Set(stock.data??[]);
 const rankOf=new Map(r.map(row=>[row.product_id,row.rank])),now=Date.now();
 if(p.error||t.error||c.error||m.error||a.error) throw new Error('Store catalogue is unavailable');
 // English addresses sit on the English copy (optional until 20261216120000_english_slugs.sql is applied).
 const slugEn=new Map(t.data.flatMap(row=>row.locale==='en'&&row.slug?[[row.product_id,row.slug] as const]:[]));
 const result:Product[]=p.data.map(row=>{
  const view=object(row.presentation), media=m.data.filter(x=>x.product_id===row.id).map(x=>x.path);
  const details=object(view.details);
  const occasion=typeof view.occasion==='string' && occasions.includes(view.occasion as Product['occasion'] & string)?view.occasion as Product['occasion']:null;
  return {...compositions.get(row.id),soldOut:unavailable.has(row.id),id:row.id,slug:row.slug,slugEn:slugEn.get(row.id)??null,kind:row.kind==='standard'?'standard':row.kind==='addon'?'addon':'gift',price:row.price_cents,occasion,size:view.size==='small'||view.size==='medium'||view.size==='large'?view.size:null,
   image:media[0]??(typeof view.image==='string'?view.image:null),gallery:media,
   galleryAspectRatio:typeof view.galleryAspectRatio==='string'?view.galleryAspectRatio:undefined,
   galleryFit:view.galleryFit==='backdrop'?'backdrop':undefined,
   categoryIds:c.data.filter(x=>x.product_id===row.id).map(x=>x.category_id),
   compareAtPrice:row.compare_at_price_cents??null,facts:readFacts(row.facts),flavors:readFlavors(row.flavors),bestsellerRank:rankOf.get(row.id)??null,createdAt:row.created_at,isNew:isRecent(row.created_at,now),
   details:typeof details.namespace==='string'?{namespace:details.namespace,specs:Array.isArray(details.specs)?details.specs.filter((x):x is string=>typeof x==='string'):[],flavors:Array.isArray(details.flavors)?details.flavors.filter((x):x is string=>typeof x==='string'):[],candleNote:details.candleNote===true,seasonalNote:details.seasonalNote===true}:undefined};
 });
 const all=withDemoMerchandising(result);
 const products=all.filter(product=>product.kind!=='addon'),addons=all.filter(product=>product.kind==='addon');
 // A set is offered only while its main product and every add-on in it are on sale.
 const sets:ProductSet[]=s.map(row=>({soldOut:unavailable.has(setCartId(row.id)),id:row.id,productId:row.product_id,name:{tr:row.name_tr,en:row.name_en},price:row.price_cents,featured:row.featured,
  items:row.store_product_set_items.map(item=>({addonId:item.addon_id,quantity:item.quantity}))}))
  .filter(set=>set.items.length>0&&setPartsTotal(set,all)!==null&&products.some(product=>product.id===set.productId));
 return {products,addons,sets,translations:t.data,areas:a.data};
});
export async function catalogueMessages(locale:string) {
 const {products,addons,sets,translations}=await storeCatalogue();
 const productMessages:Record<string,Json>={}, detailMessages:Record<string,Json>={};
 for(const product of [...products,...addons]) {
  const row=translations.find(t=>t.product_id===product.id&&t.locale===locale)??translations.find(t=>t.product_id===product.id&&t.locale==='tr');
  if(!row) continue;
  productMessages[product.id]={name:row.name,summary:row.summary,description:row.description};
  if(product.details) detailMessages[product.details.namespace]=row.details;
 }
 // Sets get their own entry so the bag can name them like any product; the summary lists the parts.
 const nameOf=(id:string)=>{const value=productMessages[id];return value&&typeof value==='object'&&!Array.isArray(value)&&typeof value.name==='string'?value.name:'';};
 for(const set of sets) productMessages[setCartId(set.id)]={name:locale==='en'?set.name.en:set.name.tr,summary:[nameOf(set.productId),...set.items.map(item=>(item.quantity>1?`${item.quantity} × `:'')+nameOf(item.addonId))].filter(Boolean).join(' + '),description:''};
 return {Products:productMessages,...detailMessages};
}

/** Everything the bag can hold: listed products, add-ons and sets (as `set:<id>` products). */
export async function bagCatalogue() {
 const {products,addons,sets}=await storeCatalogue(), all=[...products,...addons];
 return [...all,...sets.flatMap(set=>{const product=setAsProduct(set,all);return product?[product]:[];})];
}
