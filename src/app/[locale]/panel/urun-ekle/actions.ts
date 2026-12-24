'use server';
import {readComposition} from '@/lib/commerce/composition';
import {encodeProductPhoto} from '@/lib/admin/product-photo';
import {randomUUID} from 'node:crypto';
import {getLocale,getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {productSlug,productPrice} from '@/lib/commerce/product-input';
import {factsFromForm} from '@/lib/commerce/product-facts';
import {redirect} from '@/i18n/panel-navigation';
import type {Json} from '@/types/database';
export type CreateProductState={error:string};
export async function createProduct(_state:CreateProductState,form:FormData):Promise<CreateProductState> {
 const t=await getTranslations('ProductEditor'),tTr=await getTranslations({locale:'tr',namespace:'ProductEditor'}),tEn=await getTranslations({locale:'en',namespace:'ProductEditor'}),locale=await getLocale(),session=await staffSession();
 if(!session || !session.can('catalog.edit')) return {error:t('denied')};
 const text=(key:string)=>String(form.get(key)??'').trim();
 const name=text('name'),nameEn=text('nameEn')||name,description=text('description'),descriptionEn=text('descriptionEn')||description;
 const price=productPrice(text('price')), slug=productSlug(text('slug')||name), kind=text('kind'),status=text('status');
 if(!name || name.length>160 || nameEn.length>160 || description.length>10000 || descriptionEn.length>10000 || price===null || !slug || !['gift','standard','addon'].includes(kind) || !['draft','active'].includes(status)) return {error:t('invalid')};
 // English address: typed, or made from the English name. A typed one must be free; a made one simply falls back to the Turkish address.
 const typedSlugEn=text('slugEn'),slugEn=productSlug(typedSlugEn||nameEn);
 if(typedSlugEn){
  if(!slugEn) return {error:t('invalid')};
  const {data:taken}=await session.client.from('store_product_translations').select('product_id').eq('locale','en').eq('slug',slugEn).limit(1);
  if(taken?.length) return {error:t('slugEnTaken')};
 }
 const components=readComposition(form);
 if(!components)return {error:(await getTranslations('Composition'))('invalid')};
 const files=form.getAll('images').filter((value):value is File=>value instanceof File&&value.size>0);
 if(files.length>5||files.some(f=>f.size>10*1024*1024)||files.reduce((sum,f)=>sum+f.size,0)>20*1024*1024) return {error:t('imageLimit')};
 const categories=[...new Set(form.getAll('categories').map(String))];
 const id='p_'+randomUUID().replaceAll('-',''),paths:string[]=[],media:{path:string;width:number;height:number}[]=[];
 // Measures and allergens live in store_products.facts; the copy keeps only the fallback care note.
 const parsedFacts=factsFromForm(form);
 if('error' in parsedFacts) return {error:(await getTranslations('ProductFacts'))(`invalid.${parsedFacts.error}`)};
 const specs:string[]=[],detailsTr:Record<string,Json>={careTitle:tTr('information'),allergenNote:tTr('carePending')},detailsEn:Record<string,Json>={careTitle:tEn('information'),allergenNote:tEn('carePending')};
 try {
  for(const file of files) {
   const {data,width,height,extension,contentType}=await encodeProductPhoto(file),info={width,height};
   const path=`${id}/${randomUUID()}.${extension}`;
   const {error}=await session.client.storage.from('product-media').upload(path,data,{contentType,upsert:false});
   if(error) throw error;paths.push(path);
   media.push({path:session.client.storage.from('product-media').getPublicUrl(path).data.publicUrl,width:info.width,height:info.height});
  }
  // Without a code typed in, the product gets a short one from its name (VOTREPALAIS000012).
  const generated=text('sku')?null:(await session.client.rpc('store_next_sku',{p_name:name})).data;
  const payload={id,slug,sku:text('sku')||generated||id,kind,status,price_cents:price,categories,media,presentation:{occasion:null,size:null,galleryAspectRatio:media[0]?`${media[0].width} / ${media[0].height}`:'4 / 5',galleryFit:'backdrop',details:{namespace:'StoreProduct_'+id,specs,flavors:[]}},tr:{name,summary:text('summary')||description.slice(0,240),description,details:detailsTr},en:{name:nameEn,summary:text('summaryEn')||text('summary')||descriptionEn.slice(0,240),description:descriptionEn,details:detailsEn}};
  const {error}=await session.client.rpc('store_save_composed_product',{input:payload,creating:true,components});
  if(error) throw error;
  if(Object.keys(parsedFacts.facts).length) await session.client.from('store_products').update({facts:parsedFacts.facts}).eq('id',id);
  if(slugEn) await session.client.from('store_product_translations').update({slug:slugEn}).eq('product_id',id).eq('locale','en');
 } catch(error) {
  if(paths.length) await session.client.storage.from('product-media').remove(paths);
  const code=typeof error==='object'&&error&&'code' in error?error.code:'';
  return {error:code==='TR011'?(await getTranslations('Composition'))('invalid'):code==='23505'?t('duplicate'):t('saveError')};
 }
 updateTag('store-catalog');revalidatePath('/','layout');
 // Straight to the new product's own page, where photos and details can be refined.
 return redirect({href:`/panel/urunler/${id}?created=1`,locale});
}
