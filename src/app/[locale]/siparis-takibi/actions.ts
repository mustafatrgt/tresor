'use server';
import {createStoreClient} from '@/lib/supabase/server';
import {trackingCredentials,isTrackedOrder,type TrackedOrder} from '@/lib/commerce/tracking';
import {orderItemImages} from '@/lib/commerce/order-images';
export type TrackingState={order:TrackedOrder|null;error:boolean};
export async function trackOrder(_state:TrackingState,form:FormData):Promise<TrackingState>{
 const reference=String(form.get('reference')??'').trim().toUpperCase(),code=String(form.get('code')??'').trim();
 if(!trackingCredentials(reference,code))return {order:null,error:true};
 const client=await createStoreClient();if(!client)return {order:null,error:true};
 const {data,error}=await client.rpc('store_track_order',{p_reference:reference,p_code:code});
 if(error||!isTrackedOrder(data))return {order:null,error:true};
 const imageOf=await orderItemImages().catch(()=>()=>null);
 return {order:{...data,items:data.items.map(item=>({name:item.name,quantity:item.quantity,image:imageOf(null,item.name)}))},error:false};
}
