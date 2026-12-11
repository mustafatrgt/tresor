import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link,redirect} from '@/i18n/navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {OrderFilterSelect} from '@/components/admin/order-filter-select';
import {RefreshOrders} from '@/components/admin/refresh-orders';
import {AdminPageHeader} from '@/components/admin/page-header';
import {orderStatuses,orderAddress,orderDate} from '@/lib/commerce/order-display';
import {paymentOverdue} from '@/lib/commerce/payment';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function OrdersPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}){
 const {locale}=await params;setRequestLocale(locale);
 const session=await staffSession();if(!session?.can('orders.view')) return redirect({href:'/panel',locale});
 const t=await getTranslations('OrderAdmin'),a=await getTranslations('Admin'),pickup=await getTranslations('Pickup'),p=await getTranslations('OrderPayment'),q=await searchParams;
 const status=orderStatuses.includes(q.status as typeof orderStatuses[number])?q.status!:'',kind=['test','live'].includes(q.kind??'')?q.kind!:'',number=/^\d{1,12}$/.test(q.number??'')?q.number!:'',page=Math.min(100000,Math.max(1,Number.parseInt(q.page??'1',10)||1));
 let query=session.client.from('store_orders').select('id,number,status,payment_status,total_cents,email,delivery_address,fulfillment_method,is_test,created_at,payment_method,payment_due_at',{count:'exact'}).order('created_at',{ascending:false}).order('id');
 if(status) query=query.eq('status',status);
 if(kind) query=query.eq('is_test',kind==='test');
 if(number) query=query.eq('number',Number(number));
 const {data:orders,error,count}=await query.range((page-1)*20,page*20-1);
 const href=(next:number)=>{const search=new URLSearchParams({page:String(next)});if(status) search.set('status',status);if(kind) search.set('kind',kind);if(number) search.set('number',number);return `/panel/siparisler?${search}`;};
 return <><AdminPageHeader section={a('title')} title={t('title')} intro={t('intro')} actions={<RefreshOrders/>}/><p className="admin-note">{t('testNote')}</p>
 <form className="order-filters admin-card" method="get"><label className="field">{t('number')}<input name="number" type="text" inputMode="numeric" pattern="[0-9]{1,12}" maxLength={12} defaultValue={number} placeholder={t('numberHint')}/></label><OrderFilterSelect key={`status-${status}`} name="status" label={t('status')} defaultValue={status} options={[{value:'',label:t('allStatuses')},...orderStatuses.map(s=>({value:s,label:a(`orderStatus.${s}`)}))]}/><OrderFilterSelect key={`kind-${kind}`} name="kind" label={t('kind')} defaultValue={kind} options={[{value:'',label:t('allKinds')},{value:'live',label:t('live')},{value:'test',label:t('test')}]}/><button className="button" type="submit">{t('filter')}</button><Link href="/panel/siparisler" className="text-link">{t('reset')}</Link></form>
 {error?<p className="notice" role="alert">{t('loadError')}</p>:<><p role="status" className="result-count">{t('results',{count:count??0})}</p>{orders?.length?<div className="order-admin-list">{orders.map(order=>{const address=orderAddress(order.delivery_address);return <article key={order.id}><div className="order-row-top"><Link className="order-reference" href={`/panel/siparisler/${order.id}`}>{order.is_test?'TEST-':'#'}{order.number}</Link><span className={`order-state order-state-${order.status}`}>{a(`orderStatus.${order.status}`)}</span><strong>{money(order.total_cents??0,locale)}</strong></div><div className="order-row-meta"><span>{address.name||order.email}</span><time dateTime={order.created_at}>{orderDate(order.created_at,locale)}</time><span>{t(`payment.${order.payment_status}`)}{order.payment_method==='transfer'||order.payment_method==='cod'?` · ${p(`method.${order.payment_method}`)}`:''}</span>{paymentOverdue(order)&&<span className="order-payment-flag">{p('overdueFlag')}</span>}<span>{order.fulfillment_method==='pickup'?pickup('pickup'):pickup('delivery')}</span></div><Link className="text-link" href={`/panel/siparisler/${order.id}`}>{t('detail')} →</Link></article>;})}</div>:<p className="notice">{t('empty')}</p>}<nav className="order-pagination" aria-label={t('pagination')}>{page>1&&<Link className="button" href={href(page-1)}>← {t('previous')}</Link>}<span>{t('page',{page})}</span>{page*20<(count??0)&&<Link className="button" href={href(page+1)}>{t('next')} →</Link>}</nav></>}
 </>;
}
