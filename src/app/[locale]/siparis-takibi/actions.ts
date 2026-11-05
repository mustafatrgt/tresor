'use server';
import {createStoreClient} from '@/lib/supabase/server';
import {trackingCredentials,isTrackedOrder,type TrackedOrder} from '@/lib/commerce/tracking';
export type TrackingState={order:TrackedOrder|null;error:boolean};
export async function trackOrder(_state:TrackingState,form:FormData):Promise<TrackingState>{
 const reference=String(form.get('reference')??'').trim().toUpperCase(),code=String(form.get('code')??'').trim();
 if(!trackingCredentials(reference,code))return {order:null,error:true};
 const client=await createStoreClient();if(!client)return {order:null,error:true};
 const {data,error}=await client.rpc('store_track_order',{p_reference:reference,p_code:code});
 return error||!isTrackedOrder(data)?{order:null,error:true}:{order:data,error:false};
}
