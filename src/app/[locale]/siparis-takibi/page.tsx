import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {createStoreClient} from '@/lib/supabase/server';
import {GuestOrderTracking} from '@/components/shop/guest-order-tracking';
import {OrderTrackingCard} from '@/components/shop/order-tracking-card';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function TrackingPage({params}:{params:Promise<{locale:string}>}){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('Tracking'),client=await createStoreClient();
 const user=client?(await client.auth.getUser()).data.user:null;
 const result=user&&client?await client.from('store_orders').select('id,number,status,payment_status,total_cents,is_test,fulfillment_method,created_at,delivery_address,store_order_items(name_snapshot,quantity)').eq('user_id',user.id).order('created_at',{ascending:false}).limit(50):null;
 return <main id="main" className="container page-section tracking-page"><div className="page-intro"><span className="eyebrow">TRÉSOR</span><h1>{t('title')}</h1><p>{t('intro')}</p></div>{user?<section><div className="tracking-heading"><h2>{t('myOrders')}</h2><Link className="text-link" href="/hesabim">{t('account')}</Link></div><p>{t('lastOrders')}</p>{result?.error?<p role="alert">{t('loadError')}</p>:result?.data.length?<div className="tracking-orders">{result.data.map(order=>{const address=order.delivery_address&&typeof order.delivery_address==='object'&&!Array.isArray(order.delivery_address)?order.delivery_address:{};return <OrderTrackingCard key={order.id} order={{reference:`${order.is_test?'TEST-':'#'}${order.number}`,status:order.status,paymentStatus:order.payment_status,total:order.total_cents??0,isTest:order.is_test,method:order.fulfillment_method,createdAt:order.created_at,preferredDate:typeof address.date==='string'?address.date:null,preferredWindow:typeof address.window==='string'?address.window:null,items:order.store_order_items.map(i=>({name:i.name_snapshot,quantity:i.quantity}))}}/>;})}</div>:<p className="notice">{t('empty')}</p>}</section>:<p className="tracking-signin"><Link className="text-link" href="/hesabim">{t('login')}</Link><span>{t('loginHint')}</span></p>}<GuestOrderTracking/></main>;
}
