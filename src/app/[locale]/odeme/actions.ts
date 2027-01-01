'use server';
import {exceedsLimit} from '@/lib/box-limits';
import {palaisFiles} from '@/lib/commerce/palais-files';
import {getLocale,getTranslations} from 'next-intl/server';
import {revalidatePath,updateTag} from 'next/cache';
import {createStoreClient} from '@/lib/supabase/server';
import {validStreet} from '@/lib/delivery';
import type {Json} from '@/types/database';
import type {AppliedCoupon} from '@/types/shop';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {setIdOf} from '@/lib/sets';
import {money} from '@/lib/catalog';
import {legalUpdated} from '@/lib/legal-pages';
import {validOrderSource} from '@/lib/order-source';

const couponReasons=['unknown','inactive','not_started','expired','minimum','used_up','already_used','sign_in','rate_limited'] as const;
async function couponMessage(reason:unknown,minimum?:unknown) {
 const t=await getTranslations('Coupon'),locale=await getLocale();
 const key=couponReasons.find(r=>r===reason)??'unknown';
 if(key==='minimum') return typeof minimum==='number'?t('minimum',{amount:money(minimum,locale)}):t('minimumGeneric');
 return t(key);
}
/** Checks a discount code for the bag. The order action checks it again with the shopper's e-mail. */
export async function checkCoupon(code:string,subtotal:number):Promise<{coupon:AppliedCoupon}|{error:string}> {
 const t=await getTranslations('Coupon'),client=await createStoreClient();
 const clean=String(code??'').trim().toUpperCase();
 if(!client||!Number.isInteger(subtotal)||subtotal<0) return {error:t('failed')};
 if(!/^[A-Z0-9_-]{3,32}$/.test(clean)) return {error:t('unknown')};
 const {data:{user}}=await client.auth.getUser();
 const {data,error}=await client.rpc('store_check_coupon',{p_code:clean,p_subtotal:subtotal,p_email:user?.email??null});
 if(error||!data||typeof data!=='object'||Array.isArray(data)) return {error:t('failed')};
 if(data.ok!==true||typeof data.code!=='string'||(data.kind!=='percent'&&data.kind!=='fixed')||typeof data.value!=='number') return {error:await couponMessage(data.reason,data.minimum)};
 return {coupon:{code:data.code,kind:data.kind,value:data.value,minimum:typeof data.minimum==='number'?data.minimum:0}};
}
export async function createTestOrder(form:FormData) {
 const t=await getTranslations('Checkout'),client=await createStoreClient();
 if(!client) return {error:t('saveError')};
 // The pre-contract information form and the distance sales agreement must be accepted before an order (6502 / Mesafeli Sözleşmeler Yönetmeliği).
 if(form.get('legalConsent')!=='on') return {error:t('legalConsentRequired')};
 const raw=String(form.get('items')??'');
 if(raw.length>100000) return {error:t('required')};
 let items:Json;
 try {items=JSON.parse(raw);} catch {return {error:t('required')};}
 // A set travels in the bag as `set:<id>`; the database wants the main product and the set id.
 if(Array.isArray(items)&&items.some(item=>item&&typeof item==='object'&&!Array.isArray(item)&&typeof item.productId==='string'&&setIdOf(item.productId))){
  const {sets}=await storeCatalogue();
  const mapped:Json[]=[];
  for(const item of items){
   const setId=item&&typeof item==='object'&&!Array.isArray(item)&&typeof item.productId==='string'?setIdOf(item.productId):null;
   if(!setId||!item||typeof item!=='object'||Array.isArray(item)){mapped.push(item);continue;}
   const set=sets.find(s=>s.id===setId);
   if(!set) return {error:(await getTranslations('Purchase'))('setUnavailable')};
   mapped.push({...item,productId:set.productId,setId:set.id});
  }
  items=mapped;
 }
 const limitError=async()=>{return {error:(await getLocale())==='tr'?'Her ana üründen en fazla 5 kutu sipariş edebilirsiniz. Toplu sipariş için WhatsApp’tan bize ulaşın.':'Up to 5 boxes per main product. Contact us on WhatsApp for bulk orders.'};};
 const {products}=await storeCatalogue();
 if(Array.isArray(items)&&items.length){
  const lines:{productId:string;quantity:number}[]=[];
  for(const item of items){
   if(!item||typeof item!=='object'||Array.isArray(item)||typeof item.productId!=='string'||typeof item.quantity!=='number'||!Number.isInteger(item.quantity)||item.quantity<1)return {error:t('required')};
   if(!products.some(p=>p.id===item.productId))continue;
   lines.push({productId:item.productId,quantity:item.quantity});
  }
  if(exceedsLimit(lines,products))return limitError();
 }
 const fulfillment=String(form.get('fulfillment')??'delivery');
 if(!['delivery','pickup'].includes(fulfillment))return {error:t('saveError')};
 const street=String(form.get('address')??'').trim();
 if(fulfillment==='delivery'&&!validStreet(street))return {error:t('streetRequired')};
 const {data:{user}}=await client.auth.getUser();
 // The map pin, as numbers; the database works out the distance and the fee from it.
 const coordinate=(key:string)=>{const value=Number(String(form.get(key)??''));return form.get(key)!==null&&String(form.get(key)).trim()!==''&&Number.isFinite(value)?value:null;};
 const lat=coordinate('lat'),lng=coordinate('lng');
 const coupon=String(form.get('coupon')??'').trim().toUpperCase().slice(0,32);
 const payment=String(form.get('payment')??'');
 if(payment&&payment!=='transfer'&&payment!=='cod')return {error:t('methodUnavailable')};
 const input={...(payment?{payment}:{}),fulfillment,key:String(form.get('key')??''),locale:await getLocale(),items,coupon,
  email:user?.email??String(form.get('email')??'').trim(),expectedTotal:String(form.get('expectedTotal')??''),
  saveAddress:Boolean(fulfillment==='delivery'&&user&&form.get('saveAddress')),
  address:{name:String(form.get('name')??'').trim(),phone:String(form.get('phone')??'').trim(),street,buildingNo:String(form.get('buildingNo')??'').trim(),floor:String(form.get('floor')??'').trim(),apartmentNo:String(form.get('apartmentNo')??'').trim(),city:String(form.get('city')??'').trim(),district:String(form.get('district')??'').trim(),date:String(form.get('date')??''),window:String(form.get('window')??''),arrival:fulfillment==='pickup'?String(form.get('arrival')??''):'',neighborhood:String(form.get('neighborhood')??''),areaId:String(form.get('areaId')??''),hidePrice:Boolean(form.get('gift')),...(fulfillment==='delivery'&&lat!==null&&lng!==null?{lat,lng}:{})}};
 let files;
 try{files=await palaisFiles(items,form,products)}
 catch{return {error:input.locale==='tr'?'Pencere fotoğrafları işlenemedi. Lütfen sepeti kontrol edin.':'Unable to process window photos. Please check your bag.'}}
 const {data,error}=Object.keys(files).length
  ?await client.rpc('store_palais_checkout',{input:{...input,palaisFiles:files}})
  :await client.rpc('store_create_test_order',{input});
 // The database limits orders per email per hour (PT429); tell the shopper instead of a generic error.
 if(error?.code==='TR012')return limitError();
 if(error?.code==='PT429') return {error:t('tooManyOrders')};
 if(error?.code==='TR001') return {error:await couponMessage(error.details)};
 if(error?.code==='TR003') return {error:t('pausedMessage')};
 if(error?.code==='TR004') return {error:t('methodUnavailable')};
 if(error?.code==='TR002') return {error:(await getTranslations('Purchase'))('addonsOnly')};
 if(error?.code==='TR005') return {error:t('codSignIn')};
 if(error?.code==='TR006') return {error:fulfillment==='pickup'?(await getTranslations('Pickup'))('closedToday'):t('windowUnavailable')};
 if(error?.code==='TR007') return {error:(await getTranslations('Delivery'))('tooFar')};
 if(error?.code==='TR009') return {error:input.locale==='tr'?'Sepetinizdeki ürünler için yeterli stok kalmadı. Sepetinizi kontrol edip adedi azaltın.':'Insufficient stock. Check your cart and reduce the quantity.'};
 if(error?.code==='TR008') return {error:(await getTranslations('Delivery'))('pinRequired')};
 // A refused coupon is an answer, not an error, so the database can count wrong guesses.
 if(!error&&data&&typeof data==='object'&&!Array.isArray(data)&&data.error==='coupon') return {error:await couponMessage(data.reason)};
 if(error||!data||typeof data!=='object'||Array.isArray(data)||typeof data.reference!=='string'||typeof data.total!=='number'||typeof data.trackingCode!=='string') return {error:t('saveError')};
 if(payment)updateTag('store-catalog');
 // Keep the acceptance of the pre-contract form and the sales agreement with the order: when, and which revision.
 // The order already exists, so a failure here is logged rather than shown to the shopper.
 const consent=await client.rpc('store_record_legal_consent',{p_reference:data.reference,p_code:data.trackingCode,p_version:legalUpdated});
 if(consent.error||consent.data!==true) console.error('Legal consent was not recorded for order',data.reference,consent.error?.message??'');
 // The special-day page the bag was filled from, for the panel. Only known pages are kept; a failure is logged only.
 const source=String(form.get('source')??'');
 if(validOrderSource(source)){
  const recorded=await client.rpc('store_record_order_source',{p_reference:data.reference,p_code:data.trackingCode,p_source:source});
  if(recorded.error||recorded.data!==true) console.error('Order source was not recorded for order',data.reference,recorded.error?.message??'');
 }
 revalidatePath('/[locale]/hesabim','page');revalidatePath('/[locale]/panel','page');revalidatePath('/[locale]/siparis-takibi','page');revalidatePath('/[locale]/panel/siparisler','page');
 const method:'transfer'|'cod'|null=data.payment==='transfer'||data.payment==='cod'?data.payment:null;
 return {receipt:{reference:data.reference,total:data.total,trackingCode:data.trackingCode,payment:method,paymentDue:typeof data.paymentDue==='string'?data.paymentDue:null}};
}
