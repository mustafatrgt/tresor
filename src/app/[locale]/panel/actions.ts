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
export async function updateProduct(form: FormData) {
 const session=await staffSession(), t=await getTranslations('Admin');
 if(!session || !['owner','admin'].includes(session.role)) throw new Error(t('denied'));
 const id=String(form.get('id')??''), raw=String(form.get('price')??''), status=String(form.get('status')??'');
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(raw) || !['draft','active','archived'].includes(status)) throw new Error(t('invalid'));
 const cents=Math.round(Number(raw)*100);
 const {error}=await session.client.from('store_products').update({price_cents:cents,status,updated_at:new Date().toISOString()}).eq('id',id);
 if(error) throw new Error(t('saveError'));
 updateTag('store-catalog');
 revalidatePath('/','layout');
 revalidatePath('/[locale]/urun/[slug]','page');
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
