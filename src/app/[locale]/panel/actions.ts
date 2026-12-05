'use server';
import {getLocale, getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {redirect} from '@/i18n/navigation';
import {createStoreClient, staffSession} from '@/lib/supabase/server';
export async function signIn(form: FormData) {
 const locale=await getLocale(), t=await getTranslations('Admin');
 const client=await createStoreClient();
 if (!client) throw new Error(t('unconfigured'));
 const email=String(form.get('email')??'').trim(), password=String(form.get('password')??'');
 if (!email || password.length<8) redirect({href:'/panel?error=login',locale});
 const {error}=await client.auth.signInWithPassword({email,password});
 if(error) redirect({href:'/panel?error=login',locale});
 redirect({href:'/panel',locale});
}
export async function signOut() {
 const client=await createStoreClient(); await client?.auth.signOut();
 redirect({href:'/panel',locale:await getLocale()});
}
export async function updateProduct(_previous: {message:string;ok:boolean}, form: FormData) {
 const session=await staffSession(), t=await getTranslations('Admin');
 if(!session || !['owner','admin'].includes(session.role)) throw new Error(t('denied'));
 const id=String(form.get('id')??''), raw=String(form.get('price')??''), status=String(form.get('status')??'');
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(raw) || !['draft','active','archived'].includes(status)) return {message:t('invalid'),ok:false};
 const name=String(form.get('name')??'').trim(),nameEn=String(form.get('nameEn')??'').trim()||name;
 if(!name||name.length>160||nameEn.length>160)return {message:t('invalid'),ok:false};
 const sku=String(form.get('sku')??'').trim();
 const summary=String(form.get('summary')??'').trim(),summaryEn=String(form.get('summaryEn')??'').trim();
 const description=String(form.get('description')??'').trim(),descriptionEn=String(form.get('descriptionEn')??'').trim();
 if(!sku||sku.length>80||[summary,summaryEn,description,descriptionEn].some(value=>value.length>10000))return {message:t('invalid'),ok:false};
 const cents=Math.round(Number(raw)*100);
 // Optional "was" price: empty clears the discount; otherwise it must be above the selling price.
 const merch=form.get('merch')==='1',rawCompare=String(form.get('compareAt')??'').trim();
 if(merch&&rawCompare&&(!/^\d{1,7}(\.\d{1,2})?$/.test(rawCompare)||Math.round(Number(rawCompare)*100)<=cents))return {message:t('compareInvalid'),ok:false};
 const categories=[...new Set(form.getAll('categories').map(String))];
 const {error}=await session.client.rpc('store_update_product',{input:{id,price_cents:cents,status,categories,name,name_en:nameEn,sku,summary,summary_en:summaryEn,description,description_en:descriptionEn}});
 if(error) return {message:t(error.code==='23505'?'duplicateCode':'saveError'),ok:false};
 if(merch){
  const {error:merchError}=await session.client.from('store_products').update({compare_at_price_cents:rawCompare?Math.round(Number(rawCompare)*100):null,bestseller_pinned:form.get('pinned')==='on'}).eq('id',id);
  if(merchError) return {message:t('saveError'),ok:false};
 }
 updateTag('store-catalog');
 revalidatePath('/','layout');
 revalidatePath('/[locale]/urun/[slug]','page');
 return {message:t('saved'),ok:true};
}
export async function saveCrossSell(form: FormData) {
 const session=await staffSession(), t=await getTranslations('Admin');
 if(!session || !['owner','admin'].includes(session.role)) throw new Error(t('denied'));
 const source=String(form.get('source')??''), target=String(form.get('target')??''), placement=String(form.get('placement')??'product');
 if(!source || source===target || !['product','cart','checkout'].includes(placement)) throw new Error(t('invalid'));
 const {error}=await session.client.from('store_cross_sells').upsert({source_product_id:source,target_product_id:target,placement,active:true},{onConflict:'source_product_id,target_product_id,placement'});
 if(error) throw new Error(t('saveError'));
 updateTag('store-catalog');
 revalidatePath('/','layout');
 revalidatePath('/[locale]/urun/[slug]','page');
}
export async function saveDeliveryDistrict(_previous:{message:string;ok:boolean},form:FormData) {
 const session=await staffSession(),t=await getTranslations('Admin');
 if(!session||!['owner','admin'].includes(session.role))throw new Error(t('denied'));
 const city=String(form.get('city')??''),district=String(form.get('district')??''),active=String(form.get('active')??'');
 if(!city||city.length>80||!district||district.length>80||!['true','false'].includes(active))return {message:t('invalid'),ok:false};
 const {data,error}=await session.client.from('store_delivery_areas').update({active:active==='true'}).eq('city',city).eq('district',district).select('id');
 if(error||!data?.length)return {message:t('saveError'),ok:false};
 updateTag('store-catalog');revalidatePath('/','layout');
 return {message:t('saved'),ok:true};
}
