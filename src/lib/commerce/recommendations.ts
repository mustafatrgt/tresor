import type {Database} from '@/types/database';
import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {storeCatalogue} from './catalogue';
export async function recommendedProducts(sourceId:string) {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url || !key) return [];
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await client.from('store_cross_sells').select('target_product_id').eq('source_product_id',sourceId).eq('placement','product').eq('active',true).order('priority').limit(4);
 if(error || !data) return [];
 const {products}=await storeCatalogue();
 const ids=data.map(row=>row.target_product_id as string).filter(id=>id!==sourceId);
 // Until storefront migration, only recommend existing local catalogue products with matching prices.
 const {data:live,error:liveError}=await client.from('store_products').select('id,price_cents').in('id',ids).eq('status','active').eq('track_inventory',false);
 if(liveError || !live) return [];
 return ids.flatMap(id=>{const local=products.find(p=>p.id===id),remote=live.find(p=>p.id===id);return local && remote && local.price===remote.price_cents?[local]:[];});
}
