'use client';
import {useActionState, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {savePickupDiscount} from '@/app/[locale]/panel/teslimat/actions';
import type {SettingsState} from '@/app/[locale]/panel/ayarlar/actions';
import {money} from '@/lib/catalog';
import {MAX_PICKUP_DISCOUNT} from '@/lib/delivery';
import {AdminIcon} from './admin-nav';
import {AdminSubmit} from './submit';

const idle: SettingsState = {ok: false, message: ''};

/** The amount taken off the bag when a customer collects the order from the shop; 0 turns it off. */
export function PickupDiscount({cents, canEdit}: {cents: number; canEdit: boolean}) {
  const t = useTranslations('PickupDiscount'), p = useTranslations('Pickup'), locale = useLocale();
  const [state, action] = useActionState(savePickupDiscount, idle);
  const [lira, setLira] = useState(String(cents / 100));
  const value = /^\d{1,4}$/.test(lira) ? Number(lira) * 100 : NaN;
  const valid = Number.isInteger(value) && value <= MAX_PICKUP_DISCOUNT;

  return <form action={action} className="admin-card settings-card dh-card" aria-labelledby="pd-title">
    <header className="admin-card-head pe-head">
      <div className="pe-head-title"><span className="pe-icon"><AdminIcon name="percent"/></span><div><h2 id="pd-title">{t('title')}</h2><p className="admin-muted">{t('intro')}</p></div></div>
    </header>
    <div className="dh-preview" aria-live="polite">
      <span className="admin-muted">{t('preview')}</span>
      <span className="dh-chip"><AdminIcon name="store"/>{p('optionPickup')}{valid && value > 0 ? ` −${money(value, locale)}` : ''}</span>
      {valid && value === 0 && <span className="dh-none">{t('off')}</span>}
    </div>
    <fieldset className="dh-rows" disabled={!canEdit}>
      <legend className="sr-only">{t('title')}</legend>
      <label className="admin-field pay-window pd-amount">
        <span>{t('amount')}</span>
        <span className="pd-input"><input type="number" name="amount" inputMode="numeric" min={0} max={MAX_PICKUP_DISCOUNT / 100} step={1} required
          value={lira} onChange={event => setLira(event.currentTarget.value)} aria-invalid={!valid || undefined}/><span aria-hidden="true">{t('unit')}</span></span>
        <small>{t('hint')}</small>
      </label>
    </fieldset>
    {canEdit && <div className="dh-actions">
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('saving')}/>
    </div>}
  </form>;
}
