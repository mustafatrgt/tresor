'use server';
import sharp from 'sharp';
import {randomUUID} from 'node:crypto';
import {getTranslations} from 'next-intl/server';
import {updateTag,revalidatePath} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
export async function updateProductMedia(_state:{message:string;ok:boolean},form:FormData){
 const t=await getTranslations('ProductMedia'),session=await staffSession();
 if(!session||!['owner','admin'].includes(session.role))return {message:t('denied'),ok:false};
 const id=String(form.get('id')??'');if(!/^[A-Za-z0-9_-]{1,100}$/.test(id))return {message:t('invalid'),ok:false};
 let expected:string[];
 try{const value=JSON.parse(String(form.get('expected')??''));if(!Array.isArray(value)||value.some(path=>typeof path!=='string')||value.length>100)throw new Error();expected=value;}catch{return {message:t('invalid'),ok:false};}
 if(form.get('confirm')!=='on')return {message:t('confirmRequired'),ok:false};
 const files=form.getAll('images').filter((value):value is File=>value instanceof File&&value.size>0);
 if(!files.length||files.length>5||files.some(file=>file.size>10*1024*1024)||files.reduce((sum,file)=>sum+file.size,0)>20*1024*1024)return {message:t('limits'),ok:false};
 const {data:product,error:readError}=await session.client.from('store_products').select('id').eq('id',id).maybeSingle();
 if(readError||!product)return {message:t('saveError'),ok:false};
 const paths:string[]=[],media:{path:string;width:number;height:number}[]=[];
 try{
  for(const file of files){
   const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40_000_000,animated:false});
   const metadata=await image.metadata();if(!['jpeg','png','webp'].includes(metadata.format??''))throw new Error('Unsupported image');
   const {data,info}=await image.rotate().resize({width:2000,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer({resolveWithObject:true});
   const path=`${id}/${randomUUID()}.webp`;
   const {error}=await session.client.storage.from('product-media').upload(path,data,{contentType:'image/webp',upsert:false});if(error)throw error;
   paths.push(path);media.push({path:session.client.storage.from('product-media').getPublicUrl(path).data.publicUrl,width:info.width,height:info.height});
  }
  const {error}=await session.client.rpc('store_update_product_media',{input:{id,expected,media}});if(error)throw error;
 }catch(error){
  if(paths.length){
   // A network error may arrive after a committed RPC. Never remove referenced files.
   const {data:referenced,error:lookupError}=await session.client.from('store_product_media').select('path').eq('product_id',id);
   if(!lookupError){const removable=paths.filter(path=>!referenced.some(row=>row.path===session.client.storage.from('product-media').getPublicUrl(path).data.publicUrl));if(removable.length)await session.client.storage.from('product-media').remove(removable);}
  }
  const stale=typeof error==='object'&&error&&'code' in error&&error.code==='40001';
  return {message:t(stale?'stale':'saveError'),ok:false};
 }
 updateTag('store-catalog');revalidatePath('/','layout');revalidatePath('/[locale]/urun/[slug]','page');
 return {message:t('saved'),ok:true};
}
