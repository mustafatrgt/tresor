'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
export async function changeOrderStatus(_previous:{message:string;ok:boolean},form:FormData){
 const t=await getTranslations('OrderWorkflow'),session=await staffSession();
 if(!session)return {message:t('denied'),ok:false};
 const id=String(form.get('id')??''),expected=String(form.get('expected')??''),status=String(form.get('status')??''),note=String(form.get('note')??'').trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||note.length>500||(status==='cancelled'&&(note.length<5||form.get('confirmCancel')!=='on')))return {message:t('invalid'),ok:false};
 const {error}=await session.client.rpc('store_change_order_status',{p_order:id,p_expected:expected,p_status:status,p_note:note});
 if(error)return {message:t(error.code==='40001'?'stale':error.code==='42501'?'denied':'saveError'),ok:false};
 for(const path of ['/panel','/panel/siparisler','/siparis-takibi','/hesabim'])revalidatePath(`/[locale]${path}`,'page');
 revalidatePath('/[locale]/panel/siparisler/[id]','page');
 return {message:t('saved'),ok:true};
}
