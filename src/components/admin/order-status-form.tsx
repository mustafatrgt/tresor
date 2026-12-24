'use client';
import {useActionState,useState} from 'react';
import {useTranslations} from 'next-intl';
import {changeOrderStatus} from '@/app/[locale]/panel/siparisler/actions';
import {nextOrderStatuses,type OrderWorkflow} from '@/lib/commerce/order-workflow';
import {AdminIcon} from './admin-nav';
export function OrderStatusForm({order,may}:{order:OrderWorkflow&{id:string};may:{manage:boolean;cancel:boolean}}){
 const t=useTranslations('OrderWorkflow'),a=useTranslations('Admin.orderStatus');
 const options=nextOrderStatuses(order,may);
 const [choice,setChoice]=useState(options[0]??'');
 const [state,action,pending]=useActionState(changeOrderStatus,{message:'',ok:false});
 return <section className="order-detail-card order-workflow"><h2><AdminIcon name="refresh"/>{t('title')}</h2><p>{t('intro')}</p>{order.is_test&&<p className="notice">{t('test')}</p>}{!order.is_test&&order.payment_status!=='paid'&&!['cancelled','delivered'].includes(order.status)&&<p className="notice">{t(order.payment_method==='cod'?'collectBeforeDelivery':'paymentRequired')}</p>}{order.status==='cancelled'&&['paid','partially_refunded'].includes(order.payment_status)&&<p className="notice">{t('refundSeparate')}</p>}
 {options.length?<form action={action}><input type="hidden" name="id" value={order.id}/><input type="hidden" name="expected" value={order.status}/><label className="field">{t('nextStatus')}<select name="status" value={choice} disabled={pending} onChange={event=>setChoice(event.target.value)}>{options.map(status=><option key={status} value={status}>{order.fulfillment_method==='pickup'&&status==='delivered'?t('collected'):a(status)}</option>)}</select></label><label className="field">{t(choice==='cancelled'?'reason':'note')}<textarea name="note" rows={3} maxLength={500} minLength={choice==='cancelled'?5:undefined} required={choice==='cancelled'} disabled={pending}/></label>{choice==='cancelled'&&<><p className="notice">{t('cancelWarning')}</p><label className="order-cancel-confirm"><input type="checkbox" name="confirmCancel" required disabled={pending}/>{t('confirmCancel')}</label></>}<button className="button" disabled={pending}>{t(pending?'saving':'save')}</button></form>:<p>{t(['cancelled','delivered'].includes(order.status)?'terminal':'noAction')}</p>}
 {state.message&&<p className="notice" role={state.ok?'status':'alert'}>{state.message}</p>}
 </section>;
}
