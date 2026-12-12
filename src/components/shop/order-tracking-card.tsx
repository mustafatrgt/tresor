'use client';
import {useLocale,useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import type {TrackedOrder} from '@/lib/commerce/tracking';
import {OrderProgress, OrderStatus} from './order-progress';
import {OrderItems} from './order-items';
export function OrderTrackingCard({order}:{order:TrackedOrder}){
 const t=useTranslations('Tracking'),payment=useTranslations('OrderAdmin.payment'),locale=useLocale();
 const steps=order.method==='pickup'?['confirmed','preparing','delivered']:['confirmed','preparing','out_for_delivery','delivered'];
 const progress=!order.isTest&&steps.includes(order.status)&&<OrderProgress status={order.status} method={order.method}/>;
 return <article className="customer-tracking-card">
  <header><h3>{order.reference}</h3><OrderStatus status={order.status} test={order.isTest}/></header>
  {order.isTest&&<p className="tracking-card-note">{t('testNote')}</p>}
  <dl className="tracking-card-meta">
   <div><dt>{t('created')}</dt><dd><time dateTime={order.createdAt}>{new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'Europe/Istanbul'}).format(new Date(order.createdAt))}</time></dd></div>
   <div><dt>{t('payment')}</dt><dd>{payment(order.paymentStatus)}</dd></div>
   <div><dt>{t('total')}</dt><dd>{money(order.total,locale)}</dd></div>
   <div><dt>{t('method')}</dt><dd>{t(order.method==='pickup'?'pickup':'delivery')}{order.preferredDate&&<small>{order.preferredDate}{order.preferredWindow&&<>, {order.preferredWindow.replace('-','–')}</>}</small>}</dd></div>
  </dl>
  {progress||<p className="tracking-card-note">{order.isTest?t('notStarted'):order.status==='cancelled'?t('cancelled'):t('waiting')}</p>}
  <div className="tracking-card-items"><span>{t('items')}</span><OrderItems items={order.items}/></div>
 </article>;
}
