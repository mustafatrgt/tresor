'use server';
import {getLocale,getTranslations} from 'next-intl/server';
import {revalidatePath} from 'next/cache';
import {createStoreClient} from '@/lib/supabase/server';
import {validStreet} from '@/lib/delivery';
import type {Json} from '@/types/database';
export async function createTestOrder(form:FormData) {
 const t=await getTranslations('Checkout'),client=await createStoreClient();
 if(!client) return {error:t('saveError')};
 const raw=String(form.get('items')??'');
 if(raw.length>100000) return {error:t('required')};
 let items:Json;
 try {items=JSON.parse(raw);} catch {return {error:t('required')};}
 const fulfillment=String(form.get('fulfillment')??'delivery');
 if(!['delivery','pickup'].includes(fulfillment))return {error:t('saveError')};
 const street=String(form.get('address')??'').trim();
 if(fulfillment==='delivery'&&!validStreet(street))return {error:t('streetRequired')};
 const {data:{user}}=await client.auth.getUser();
 const input={fulfillment,key:String(form.get('key')??''),locale:await getLocale(),items,
  email:user?.email??String(form.get('email')??'').trim(),expectedTotal:String(form.get('expectedTotal')??''),
  saveAddress:Boolean(fulfillment==='delivery'&&user&&form.get('saveAddress')),
  address:{name:String(form.get('name')??'').trim(),phone:String(form.get('phone')??'').trim(),street,buildingNo:String(form.get('buildingNo')??'').trim(),floor:String(form.get('floor')??'').trim(),apartmentNo:String(form.get('apartmentNo')??'').trim(),city:String(form.get('city')??'').trim(),district:String(form.get('district')??'').trim(),date:String(form.get('date')??''),neighborhood:String(form.get('neighborhood')??''),areaId:String(form.get('areaId')??''),hidePrice:Boolean(form.get('gift'))}};
 const {data,error}=await client.rpc('store_create_test_order',{input});
 // The database limits orders per email per hour (PT429); tell the shopper instead of a generic error.
 if(error?.code==='PT429') return {error:t('tooManyOrders')};
 if(error||!data||typeof data!=='object'||Array.isArray(data)||typeof data.reference!=='string'||typeof data.total!=='number'||typeof data.trackingCode!=='string') return {error:t('saveError')};
 revalidatePath('/[locale]/hesabim','page');revalidatePath('/[locale]/panel','page');revalidatePath('/[locale]/siparis-takibi','page');revalidatePath('/[locale]/panel/siparisler','page');
 return {receipt:{reference:data.reference,total:data.total,trackingCode:data.trackingCode}};
}
