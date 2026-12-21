'use client';
import {useActionState, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {saveDeliveryPricing} from '@/app/[locale]/panel/teslimat/actions';
import type {SettingsState} from '@/app/[locale]/panel/ayarlar/actions';
import {money} from '@/lib/catalog';
import {deliveryQuote, parseLatLng, type DistancePricing} from '@/lib/delivery-fee';
import {AdminIcon} from './admin-nav';
import {AdminSubmit} from './submit';

const idle: SettingsState = {ok: false, message: ''};
const decimal = (text: string) => {const value = Number(text.trim().replace(',', '.')); return text.trim() !== '' && Number.isFinite(value) ? value : NaN;};

/** The shop's location and the distance fee: free within a radius, then a fee per started km, up to a limit. */
export function DeliveryPricing({pricing, canEdit}: {pricing: DistancePricing; canEdit: boolean}) {
  const t = useTranslations('DeliveryPricing'), locale = useLocale();
  const [state, action] = useActionState(saveDeliveryPricing, idle);
  const [place, setPlace] = useState(pricing.origin ? `${pricing.origin.lat}, ${pricing.origin.lng}` : '');
  const [free, setFree] = useState(String(pricing.freeKm));
  const [perKm, setPerKm] = useState(String(pricing.perKmCents / 100));
  const [max, setMax] = useState(pricing.maxKm === null ? '' : String(pricing.maxKm));
  const origin = parseLatLng(place), freeKm = decimal(free), perKmCents = /^\d{1,4}$/.test(perKm) ? Number(perKm) * 100 : NaN, maxKm = max.trim() === '' ? null : decimal(max);
  const valid = Number.isFinite(freeKm) && Number.isFinite(perKmCents) && (maxKm === null || Number.isFinite(maxKm));
  const km = (value: number) => new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {maximumFractionDigits: 2}).format(value);
  // Three sample distances, worked out with the same rule checkout uses.
  const examples = valid && origin ? [3, freeKm + 0.4, freeKm + 2.6].map(distance => {
    const point = {lat: origin.lat + distance / 111.32, lng: origin.lng};
    return {distance, quote: deliveryQuote({origin, freeKm, perKmCents, maxKm}, point)};
  }) : [];

  return <form action={action} className="admin-card settings-card dh-card" aria-labelledby="dp-title">
    <header className="admin-card-head pe-head">
      <div className="pe-head-title"><span className="pe-icon"><AdminIcon name="pin"/></span><div><h2 id="dp-title">{t('title')}</h2><p className="admin-muted">{t('intro')}</p></div></div>
    </header>
    <div className="dh-preview" aria-live="polite">
      {!origin ? <span className="dh-none">{t('off')}</span> : <>
        <span className="admin-muted">{t('preview')}</span>
        {examples.map(({distance, quote}) => <span key={distance} className="dh-chip">{km(Math.round(distance * 10) / 10)} km · {quote.status === 'ok' ? (quote.fee ? money(quote.fee, locale) : t('freeChip')) : t('tooFar')}</span>)}
      </>}
    </div>
    <fieldset className="dh-rows" disabled={!canEdit}>
      <legend className="sr-only">{t('title')}</legend>
      <label className="admin-field pay-window">
        <span>{t('location')}</span>
        <input name="location" value={place} onChange={event => setPlace(event.currentTarget.value)} placeholder="37.0412, 35.3121" autoComplete="off" aria-invalid={place.trim() !== '' && !origin || undefined}/>
        <small>{t('locationHint')}{origin && <> · <a href={`https://www.openstreetmap.org/?mlat=${origin.lat}&mlon=${origin.lng}#map=17/${origin.lat}/${origin.lng}`} target="_blank" rel="noopener">{t('check')}</a></>}</small>
      </label>
      <div className="dp-grid">
        <label className="admin-field"><span>{t('free')}</span><span className="pd-input"><input name="freeKm" inputMode="decimal" required value={free} onChange={event => setFree(event.currentTarget.value)} aria-invalid={!Number.isFinite(freeKm) || undefined}/><span aria-hidden="true">km</span></span></label>
        <label className="admin-field"><span>{t('perKm')}</span><span className="pd-input"><input name="perKm" type="number" inputMode="numeric" min={0} max={1000} step={1} required value={perKm} onChange={event => setPerKm(event.currentTarget.value)}/><span aria-hidden="true">{t('unit')}</span></span></label>
        <label className="admin-field"><span>{t('max')}</span><span className="pd-input"><input name="maxKm" inputMode="decimal" value={max} onChange={event => setMax(event.currentTarget.value)} placeholder={t('noLimit')} aria-invalid={maxKm !== null && !Number.isFinite(maxKm) || undefined}/><span aria-hidden="true">km</span></span></label>
      </div>
      <small className="admin-muted">{t('hint')}</small>
    </fieldset>
    {canEdit && <div className="dh-actions">
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('saving')}/>
    </div>}
  </form>;
}
