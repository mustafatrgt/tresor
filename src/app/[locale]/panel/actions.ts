'use server';
import {readComposition} from '@/lib/commerce/composition';
import {getLocale, getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {createStoreClient, staffSession} from '@/lib/supabase/server';
import {factsFromForm} from '@/lib/commerce/product-facts';
import {productSlug} from '@/lib/commerce/product-input';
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
 if(!session || !session.can('catalog.edit')) throw new Error(t('denied'));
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
 const components=readComposition(form),kind=String(form.get('kind')??'');
 if(!components)return {message:(await getTranslations('Composition'))('invalid'),ok:false};
 const {error}=await session.client.rpc('store_save_composed_product',{creating:false,components,input:{id,kind,price_cents:cents,status,categories,name,name_en:nameEn,sku,summary,summary_en:summaryEn,description,description_en:descriptionEn}});
 if(error?.code==='TR011')return {message:(await getTranslations('Composition'))('invalid'),ok:false};
 if(error) return {message:t(error.code==='23505'?'duplicateCode':'saveError'),ok:false};
 // English address (/en/product/<slug>); blank makes one from the English name. Absent means the form predates the field.
 const rawSlugEn=form.get('slugEn');
 if(rawSlugEn!==null){
  const slugEn=productSlug(String(rawSlugEn).trim()||nameEn||name);
  if(!slugEn) return {message:t('invalid'),ok:false};
  const {error:slugError}=await session.client.from('store_product_translations').update({slug:slugEn}).eq('product_id',id).eq('locale','en');
  if(slugError) return {message:slugError.code==='23505'?(await getTranslations('ProductEditor'))('slugEnTaken'):t('saveError'),ok:false};
 }
 if(merch){
  const {error:merchError}=await session.client.from('store_products').update({compare_at_price_cents:rawCompare?Math.round(Number(rawCompare)*100):null,bestseller_pinned:form.get('pinned')==='on'}).eq('id',id);
  if(merchError) return {message:t('saveError'),ok:false};
 }
 // VAT: blank follows the store rate. Absent means the form predates the VAT field.
 const rawVat=form.get('vat');
 if(rawVat!==null){
  const vat=String(rawVat).trim();
  if(vat&&(!/^\d{1,3}$/.test(vat)||Number(vat)>100))return {message:t('invalid'),ok:false};
  const {error:vatError}=await session.client.from('store_products').update({vat_rate:vat?Number(vat):null}).eq('id',id);
  if(vatError) return {message:t('saveError'),ok:false};
 }
 // Measures, storage and allergens. Absent means the form predates these fields.
 if(form.get('facts')==='1'){
  const parsed=factsFromForm(form);
  if('error' in parsed) return {message:(await getTranslations('ProductFacts'))(`invalid.${parsed.error}`),ok:false};
  const {error:factsError}=await session.client.from('store_products').update({facts:parsed.facts}).eq('id',id);
  if(factsError) return {message:(await getTranslations('ProductFacts'))('savePending'),ok:false};
 }
 updateTag('store-catalog');
 revalidatePath('/','layout');
 revalidatePath('/[locale]/urun/[slug]','page');
 return {message:t('saved'),ok:true};
}
/** A fresh short product code for the editor's "new code" button. */
export async function suggestSku(name: string): Promise<string | null> {
 const session=await staffSession();
 if(!session || !session.can('catalog.edit') || typeof name!=='string' || name.length>160) return null;
 const {data,error}=await session.client.rpc('store_next_sku',{p_name:name.trim()});
 return error||typeof data!=='string'?null:data;
}
export async function saveCrossSell(form: FormData) {
 const session=await staffSession(), t=await getTranslations('Admin');
 if(!session || !session.can('catalog.edit')) throw new Error(t('denied'));
 const source=String(form.get('source')??''), target=String(form.get('target')??''), placement=String(form.get('placement')??'product');
 if(!source || source===target || !['product','cart','checkout'].includes(placement)) throw new Error(t('invalid'));
 const {error}=await session.client.from('store_cross_sells').upsert({source_product_id:source,target_product_id:target,placement,active:true},{onConflict:'source_product_id,target_product_id,placement'});
 if(error) throw new Error(t('saveError'));
 updateTag('store-catalog');
 revalidatePath('/','layout');
 revalidatePath('/[locale]/urun/[slug]','page');
}
export type DeliveryChange = {city: string; district: string; ids?: string[]; active: boolean};
/**
 * Opens or closes delivery for a whole district, or only for the listed neighbourhoods in it.
 * Returns how many neighbourhoods changed so the panel can confirm the right count.
 */
export async function setDeliveryAreas(change: DeliveryChange): Promise<{ok: boolean; count: number}> {
 const session=await staffSession();
 if(!session||!session.can('delivery.manage')) return {ok:false,count:0};
 const {city,district,ids,active}=change??{};
 if(typeof city!=='string'||!city||city.length>80||typeof district!=='string'||!district||district.length>80||typeof active!=='boolean') return {ok:false,count:0};
 if(ids!==undefined&&(!Array.isArray(ids)||!ids.length||ids.length>500||ids.some(id=>typeof id!=='string'||!/^[a-z0-9-]{1,40}$/.test(id)))) return {ok:false,count:0};
 let query=session.client.from('store_delivery_areas').update({active}).eq('city',city).eq('district',district);
 if(ids) query=query.in('id',ids);
 const {data,error}=await query.select('id');
 if(error||!data?.length) return {ok:false,count:0};
 updateTag('store-catalog');revalidatePath('/','layout');
 return {ok:true,count:data.length};
}

// ---- Coupons ----
const lira=(raw:string)=>/^\d{1,7}(\.\d{1,2})?$/.test(raw)?Math.round(Number(raw)*100):null;
/** Dates are entered as store-local days (Europe/Istanbul, UTC+3 all year): a coupon runs from the start of its first day to the end of its last. */
const dayStart=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)?`${day}T00:00:00+03:00`:null;
const dayEnd=(day:string)=>/^\d{4}-\d{2}-\d{2}$/.test(day)?`${day}T23:59:59+03:00`:null;
export async function saveCoupon(_previous:{message:string;ok:boolean},form:FormData) {
 const session=await staffSession(),t=await getTranslations('AdminShell');
 if(!session||!session.can('coupons.manage')) return {message:t('coupon.denied'),ok:false};
 const id=String(form.get('id')??''),code=String(form.get('code')??'').trim().toUpperCase(),kind=String(form.get('kind')??'');
 if(!/^[A-Z0-9_-]{3,32}$/.test(code)) return {message:t('coupon.codeInvalid'),ok:false};
 if(kind!=='percent'&&kind!=='fixed') return {message:t('coupon.invalid'),ok:false};
 const rawValue=String(form.get('value')??'').trim();
 const value=kind==='percent'?(/^\d{1,3}$/.test(rawValue)&&Number(rawValue)>=1&&Number(rawValue)<=100?Number(rawValue):null):lira(rawValue);
 if(!value) return {message:t(kind==='percent'?'coupon.percentInvalid':'coupon.amountInvalid'),ok:false};
 const rawMinimum=String(form.get('minimum')??'').trim(),minimum=rawMinimum?lira(rawMinimum):0;
 const rawLimit=String(form.get('limit')??'').trim(),limit=rawLimit?(/^\d{1,6}$/.test(rawLimit)&&Number(rawLimit)>0?Number(rawLimit):null):null;
 if(minimum===null||(rawLimit&&limit===null)) return {message:t('coupon.invalid'),ok:false};
 const startsRaw=String(form.get('starts')??''),endsRaw=String(form.get('ends')??'');
 const starts=startsRaw?dayStart(startsRaw):new Date().toISOString(),ends=endsRaw?dayEnd(endsRaw):null;
 if(!starts||(endsRaw&&!ends)||(ends&&ends<=starts)) return {message:t('coupon.datesInvalid'),ok:false};
 const note=String(form.get('note')??'').trim().slice(0,200)||null;
 const row={code,kind,value,minimum_cents:minimum,usage_limit:limit,starts_at:starts,ends_at:ends,active:form.get('active')==='on',once_per_customer:form.get('once')==='on',note};
 const {error}=id?await session.client.from('store_coupons').update(row).eq('id',id):await session.client.from('store_coupons').insert(row);
 if(error) return {message:t(error.code==='23505'?'coupon.duplicate':'coupon.saveError'),ok:false};
 revalidatePath('/[locale]/panel/kuponlar','page');
 return {message:t(id?'coupon.updated':'coupon.created',{code}),ok:true};
}
export async function setCouponActive(form:FormData) {
 const session=await staffSession();
 if(!session||!session.can('coupons.manage')) return;
 await session.client.from('store_coupons').update({active:form.get('active')==='true'}).eq('id',String(form.get('id')??''));
 revalidatePath('/[locale]/panel/kuponlar','page');
}
/** Only coupons that were never used can be deleted; used ones stay so past orders keep their record. */
export async function deleteCoupon(form:FormData) {
 const session=await staffSession();
 if(!session||!session.can('coupons.manage')) return;
 const id=String(form.get('id')??'');
 const {count}=await session.client.from('store_coupon_redemptions').select('order_id',{count:'exact',head:true}).eq('coupon_id',id);
 if(count) await session.client.from('store_coupons').update({active:false}).eq('id',id);
 else await session.client.from('store_coupons').delete().eq('id',id);
 revalidatePath('/[locale]/panel/kuponlar','page');
}

// ---- Add-ons and sets ----
const refreshShop=()=>{updateTag('store-catalog');revalidatePath('/','layout');revalidatePath('/[locale]/panel/setler','page');};
/** Turns a product into an add-on (or back into a main product). Add-ons are never listed on their own. */
export async function setProductKind(form:FormData) {
 const session=await staffSession();
 if(!session||!session.can('catalog.edit')) return;
 const kind=String(form.get('kind')??'');
 if(!['standard','gift','addon'].includes(kind)) return;
 await session.client.from('store_products').update({kind}).eq('id',String(form.get('id')??''));
 refreshShop();
}
export async function saveSet(_previous:{message:string;ok:boolean},form:FormData) {
 const session=await staffSession(),t=await getTranslations('AdminShell');
 if(!session||!session.can('catalog.edit')) return {message:t('set.denied'),ok:false};
 const id=String(form.get('id')??''),productId=String(form.get('product')??'');
 const nameTr=String(form.get('nameTr')??'').trim(),nameEn=String(form.get('nameEn')??'').trim()||nameTr;
 const price=lira(String(form.get('price')??'').trim());
 if(!productId) return {message:t('set.productRequired'),ok:false};
 if(nameTr.length<2||nameTr.length>160||nameEn.length>160) return {message:t('set.nameInvalid'),ok:false};
 if(!price) return {message:t('set.priceInvalid'),ok:false};
 const items=form.getAll('addon').map(String).filter(Boolean).map(addon=>({addon_id:addon,quantity:Math.min(10,Math.max(1,Number(form.get(`qty-${addon}`))||1))}));
 if(!items.length||new Set(items.map(i=>i.addon_id)).size!==items.length) return {message:t('set.addonsRequired'),ok:false};
 const row={product_id:productId,name_tr:nameTr,name_en:nameEn,price_cents:price,active:form.get('active')==='on',featured:form.get('featured')==='on',updated_at:new Date().toISOString()};
 const saved=id?await session.client.from('store_product_sets').update(row).eq('id',id).select('id').single():await session.client.from('store_product_sets').insert(row).select('id').single();
 if(saved.error||!saved.data) return {message:t('set.saveError'),ok:false};
 const setId=saved.data.id;
 const removed=await session.client.from('store_product_set_items').delete().eq('set_id',setId);
 const added=removed.error?removed:await session.client.from('store_product_set_items').insert(items.map(item=>({...item,set_id:setId})));
 if(added.error) return {message:t('set.saveError'),ok:false};
 refreshShop();
 return {message:t(id?'set.updated':'set.created'),ok:true};
}
export async function deleteSet(form:FormData) {
 const session=await staffSession();
 if(!session||!session.can('catalog.edit')) return;
 await session.client.from('store_product_sets').delete().eq('id',String(form.get('id')??''));
 refreshShop();
}
/** Approves or rejects a customer review; only approved ones show on the product page. */
export async function moderateReview(form: FormData) {
 const session=await staffSession(), t=await getTranslations('AdminShell');
 if(!session || !session.can('catalog.edit')) throw new Error(t('review.saveError'));
 const id=String(form.get('id')??''), status=String(form.get('status')??'');
 if(!/^[0-9a-f-]{36}$/i.test(id) || !['approved','rejected'].includes(status)) throw new Error(t('review.saveError'));
 const {error}=await session.client.rpc('store_moderate_review',{p_id:id,p_status:status});
 if(error) throw new Error(t('review.saveError'));
 updateTag('store-reviews');
 revalidatePath('/[locale]/urun/[slug]','page');
 revalidatePath('/[locale]/panel/yorumlar','page');
 revalidatePath('/[locale]/panel','page');
}
