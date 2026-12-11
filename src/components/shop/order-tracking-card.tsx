'use client';
import {useLocale,useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import type {TrackedOrder} from '@/lib/commerce/tracking';
export function OrderTrackingCard({order}:{order:TrackedOrder}){
 const t=useTranslations('Tracking'),status=useTranslations('Admin.orderStatus'),payment=useTranslations('OrderAdmin.payment'),locale=useLocale();
 const steps=order.method==='pickup'?['confirmed','preparing','delivered']:['confirmed','preparing','out_for_delivery','delivered'];
 const current=steps.indexOf(order.status);
 return <article className="customer-tracking-card"><div className="customer-order-heading"><h2>{order.reference}</h2><span className="order-state">{status(order.status)}</span></div>{order.isTest&&<p className="notice">{t('testNote')}</p>}<p>{t('created')}: <time dateTime={order.createdAt}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Europe/Istanbul'}).format(new Date(order.createdAt))}</time></p><p>{t('payment')}: {payment(order.paymentStatus)} · {money(order.total,locale)}</p><p>{t(order.method==='pickup'?'pickup':'delivery')}{order.preferredDate&&<> · {t('preferredDate')}: {order.preferredDate}{order.preferredWindow&&<>, {order.preferredWindow.replace('-','–')}</>}</>}</p>
 {!order.isTest&&current>=0?<ol className="tracking-steps">{steps.map((step,index)=><li key={step} data-complete={index<=current} aria-current={index===current?'step':undefined}><span aria-hidden="true">{index<current?'✓':index+1}</span>{order.method==='pickup'&&step==='delivered'?t('collected'):status(step)}</li>)}</ol>:<p>{order.isTest?t('notStarted'):order.status==='cancelled'?t('cancelled'):t('waiting')}</p>}
 <ul>{order.items.map((item,i)=><li key={i}>{item.quantity} × {item.name}</li>)}</ul>
 </article>;
}
