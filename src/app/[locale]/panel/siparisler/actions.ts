'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
export async function changeOrderStatus(_previous:{message:string;ok:boolean},form:FormData){
 const t=await getTranslations('OrderWorkflow'),session=await staffSession();
 if(!session)return {message:t('denied'),ok:false};
 const id=String(form.get('id')??''),expected=String(form.get('expected')??''),status=String(form.get('status')??''),note=String(form.get('note')??'').trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||note.length>500||(status==='cancelled'&&(note.length<5||form.get('confirmCancel')!=='on')))return {message:t('invalid'),ok:false};
 const {error}=await session.client.rpc('store_change_order_status',{p_order:id,p_expected:expected,p_status:status,p_note:note});
 if(error)return {message:t(error.code==='40001'?'stale':error.code==='42501'?'denied':'saveError'),ok:false};
 if(status==='cancelled')updateTag('store-catalog');
 for(const path of ['/panel','/panel/siparisler','/siparis-takibi','/hesabim'])revalidatePath(`/[locale]${path}`,'page');
 revalidatePath('/[locale]/panel/siparisler/[id]','page');
 return {message:t('saved'),ok:true};
}
/** Records that a bank transfer arrived or the card was charged on delivery. Managers only; the database checks too. */
export async function markOrderPaid(_previous:{message:string;ok:boolean},form:FormData){
 const t=await getTranslations('OrderPayment'),session=await staffSession();
 if(!session?.can('orders.cancel'))return {message:t('denied'),ok:false};
 const id=String(form.get('id')??''),note=String(form.get('note')??'').trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||note.length>500||form.get('confirm')!=='on')return {message:t('invalid'),ok:false};
 const {error}=await session.client.rpc('store_mark_order_paid',{p_order:id,p_note:note});
 if(error)return {message:t(error.code==='42501'?'denied':error.code==='22023'?'notAllowed':'saveError'),ok:false};
 for(const path of ['/panel','/panel/siparisler','/siparis-takibi','/hesabim'])revalidatePath(`/[locale]${path}`,'page');
 revalidatePath('/[locale]/panel/siparisler/[id]','page');
 return {message:t('saved'),ok:true};
}

export async function getPalaisPrints(target:string){
 const session=await staffSession();
 if(!session?.can('orders.view'))return null;
 const {data,error}=await session.client.rpc('store_palais_photos',{target});
 if(error||!Array.isArray(data)||data.length!==4)return null;
 return data.map(value=>typeof value==='string'&&/^\/9j\/[a-zA-Z0-9+/]+=*$/.test(value)?value:null);
}

export async function saveBoxNote(order:string,item:string,copy:number,revision:number,text:string){
 const session=await staffSession();
 if(!session?.can('orders.manage')||!session.can('orders.view'))return 'denied';
 if(typeof text!=='string'||!text.trim()||text.length>120)return 'invalid';
 const {error}=await session.client.rpc('store_save_box_note',{
  p_order:order,p_item:item,p_copy:copy,p_expected:revision,p_message:text.trim()
 });
 if(error)return error.code==='40001'?'stale':error.code==='22023'?'closed':'error';
 revalidatePath('/[locale]/panel/siparisler/[id]','page');
 return 'saved';
}
