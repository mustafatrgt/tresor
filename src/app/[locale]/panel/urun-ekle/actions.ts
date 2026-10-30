'use server';
import sharp from 'sharp';
import {randomUUID} from 'node:crypto';
import {getLocale,getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {productSlug,productPrice} from '@/lib/commerce/product-input';
import {redirect} from '@/i18n/navigation';
import type {Json} from '@/types/database';
export type CreateProductState={error:string};
export async function createProduct(_state:CreateProductState,form:FormData):Promise<CreateProductState> {
 const t=await getTranslations('ProductEditor'),tTr=await getTranslations({locale:'tr',namespace:'ProductEditor'}),tEn=await getTranslations({locale:'en',namespace:'ProductEditor'}),locale=await getLocale(),session=await staffSession();
 if(!session || !['owner','admin'].includes(session.role)) return {error:t('denied')};
 const text=(key:string)=>String(form.get(key)??'').trim();
 const name=text('name'),nameEn=text('nameEn')||name,description=text('description'),descriptionEn=text('descriptionEn')||description;
 const price=productPrice(text('price')), slug=productSlug(text('slug')||name), kind=text('kind'),status=text('status');
 if(!name || name.length>160 || nameEn.length>160 || description.length>10000 || descriptionEn.length>10000 || price===null || !slug || !['gift','standard'].includes(kind) || !['draft','active'].includes(status)) return {error:t('invalid')};
 const files=form.getAll('images').filter((value):value is File=>value instanceof File&&value.size>0);
 if(files.length>5||files.some(f=>f.size>10*1024*1024)||files.reduce((sum,f)=>sum+f.size,0)>20*1024*1024) return {error:t('imageLimit')};
 const categories=[...new Set(form.getAll('categories').map(String))];
 const id='p_'+randomUUID().replaceAll('-',''),paths:string[]=[],media:{path:string;width:number;height:number}[]=[];
 const specs:string[]=[],detailsTr:Record<string,Json>={careTitle:tTr('information'),allergenNote:text('care')||tTr('carePending')},detailsEn:Record<string,Json>={careTitle:tEn('information'),allergenNote:text('careEn')||text('care')||tEn('carePending')};
 for(const key of ['servings','weight','boxSize'] as const) {
  const value=text(key);if(value){specs.push(key);detailsTr[key]=tTr(key);detailsTr[key+'Value']=value;detailsEn[key]=tEn(key);detailsEn[key+'Value']=text(key+'En')||value;}
 }
 try {
  for(const file of files) {
   const input=Buffer.from(await file.arrayBuffer());
   const image=sharp(input,{limitInputPixels:40_000_000,animated:false});const metadata=await image.metadata();
   if(!['png','jpeg','webp'].includes(metadata.format??'')) throw new Error('Unsupported image');
   const {data,info}=await image.rotate().resize({width:2000,height:2400,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer({resolveWithObject:true});
   const path=`${id}/${randomUUID()}.webp`;
   const {error}=await session.client.storage.from('product-media').upload(path,data,{contentType:'image/webp',upsert:false});
   if(error) throw error;paths.push(path);
   media.push({path:session.client.storage.from('product-media').getPublicUrl(path).data.publicUrl,width:info.width,height:info.height});
  }
  const payload={id,slug,sku:text('sku')||id,kind,status,price_cents:price,categories,media,presentation:{occasion:null,size:null,galleryAspectRatio:media[0]?`${media[0].width} / ${media[0].height}`:'4 / 5',galleryFit:'backdrop',details:{namespace:'StoreProduct_'+id,specs,flavors:[]}},tr:{name,summary:text('summary')||description.slice(0,240),description,details:detailsTr},en:{name:nameEn,summary:text('summaryEn')||text('summary')||descriptionEn.slice(0,240),description:descriptionEn,details:detailsEn}};
  const {error}=await session.client.rpc('store_create_product',{input:payload});
  if(error) throw error;
 } catch(error) {
  if(paths.length) await session.client.storage.from('product-media').remove(paths);
  const code=typeof error==='object'&&error&&'code' in error?error.code:'';
  return {error:code==='23505'?t('duplicate'):t('saveError')};
 }
 updateTag('store-catalog');revalidatePath('/','layout');
 return redirect({href:'/panel?created=1',locale});
}
