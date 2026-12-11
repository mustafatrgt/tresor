'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {markOrderPaid} from '@/app/[locale]/panel/siparisler/actions';
import {AdminIcon} from './admin-nav';
import {AdminSubmit} from './submit';

/** How the order is being paid, its deadline, and the manager's "payment received" step. */
export function OrderPayment({id, method, paid, overdue, due, paidAt, canConfirm, cancelled}: {
  id: string; method: 'transfer' | 'cod' | null; paid: boolean; overdue: boolean; due: string | null; paidAt: string | null; canConfirm: boolean; cancelled: boolean;
}) {
  const t = useTranslations('OrderPayment'), [state, action] = useActionState(markOrderPaid, {message: '', ok: false});
  const icon = method === 'transfer' ? 'bank' : method === 'cod' ? 'door' : 'payments';
  const open = Boolean(method) && !paid && !cancelled;
  return <section className="order-detail-card order-payment" data-state={paid ? 'paid' : overdue ? 'overdue' : open ? 'waiting' : undefined} aria-labelledby="order-payment-title">
    <div className="order-payment-head">
      <span className="pe-icon"><AdminIcon name={icon}/></span>
      <div>
        <h2 id="order-payment-title">{method ? t(`method.${method}`) : t('method.none')}</h2>
        <p>{paid ? (paidAt ? t('paidAt', {date: paidAt}) : t('paid')) : cancelled ? t('cancelled') : overdue ? t('overdue', {date: due ?? ''}) : method === 'transfer' ? t('waitingTransfer', {date: due ?? ''}) : method === 'cod' ? t('waitingCod') : t('noMethod')}</p>
      </div>
      {overdue && !paid && <span className="order-payment-flag">{t('overdueFlag')}</span>}
    </div>
    {open && canConfirm && <form action={action} className="order-payment-form">
      <input type="hidden" name="id" value={id}/>
      <label className="admin-field"><span>{t('note')}</span><input name="note" maxLength={500} placeholder={method === 'transfer' ? t('notePlaceholderTransfer') : t('notePlaceholderCod')}/></label>
      <label className="checkbox-field"><input type="checkbox" name="confirm" required/>{method === 'transfer' ? t('confirmTransfer') : t('confirmCod')}</label>
      <AdminSubmit label={t('markPaid')} pendingLabel={t('saving')}/>
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
    </form>}
    {open && !canConfirm && <p className="admin-muted">{t('managerOnly')}</p>}
  </section>;
}
