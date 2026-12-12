import {pageMetadata} from '@/lib/seo';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {createStoreClient} from '@/lib/supabase/server';
import {GuestOrderTracking} from '@/components/shop/guest-order-tracking';
import {OrderTrackingCard} from '@/components/shop/order-tracking-card';
import {Icon} from '@/components/ui';
import {orderItemImages} from '@/lib/commerce/order-images';
export const dynamic='force-dynamic';
export async function generateMetadata({params}:PageProps<'/[locale]/siparis-takibi'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'Tracking'});return pageMetadata(locale,'/siparis-takibi',t('title'),t('intro'),undefined,true);}
export default async function TrackingPage({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('Tracking'),client=await createStoreClient();
 const user=client?(await client.auth.getUser()).data.user:null;
 const result=user&&client?await client.from('store_orders').select('id,number,status,payment_status,total_cents,is_test,fulfillment_method,created_at,delivery_address,store_order_items(product_id,name_snapshot,quantity)').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50):null;
 const imageOf=result?.data?.length?await orderItemImages().catch(()=>()=>null):()=>null;
 return <main id="main" className="container page-section tracking-page">
  <div className="page-intro"><span className="eyebrow">Trésor</span><h1>{t('title')}</h1><p>{t('intro')}</p></div>
  {user&&<section className="tracking-mine" aria-labelledby="tracking-mine-title"><div className="tracking-heading"><div><h2 id="tracking-mine-title">{t('myOrders')}</h2><p>{t('lastOrders')}</p></div><Link className="text-link" href="/hesabim">{t('account')}<Icon name="arrow"/></Link></div>{result?.error?<p className="auth-notice auth-notice-error" role="alert">{t('loadError')}</p>:result?.data.length?<div className="tracking-orders">{result.data.map(order=>{const address=order.delivery_address&&typeof order.delivery_address==='object'&&!Array.isArray(order.delivery_address)?order.delivery_address:{};return <OrderTrackingCard key={order.id} order={{reference:`${order.is_test?'TEST-':'#'}${order.number}`,status:order.status,paymentStatus:order.payment_status,total:order.total_cents??0,isTest:order.is_test,method:order.fulfillment_method,createdAt:order.created_at,preferredDate:typeof address.date==='string'?address.date:null,preferredWindow:typeof address.window==='string'?address.window:null,items:order.store_order_items.map(i=>({name:i.name_snapshot,quantity:i.quantity,image:imageOf(i.product_id,i.name_snapshot)}))}}/>;})}</div>:<p className="auth-notice">{t('empty')}</p>}</section>}
  <div className={user?'tracking-grid tracking-grid-single':'tracking-grid'}>
   <GuestOrderTracking/>
   {!user&&<aside className="tracking-member"><span className="tracking-member-mark" aria-hidden="true"><Icon name="lock"/></span><h2>{t('memberTitle')}</h2><p>{t('loginHint')}</p><Link className="button button-light" href="/hesabim">{t('login')}<Icon name="arrow"/></Link></aside>}
  </div>
 </main>;
}
