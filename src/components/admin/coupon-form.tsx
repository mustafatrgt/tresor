'use client';
import {useActionState, useState} from 'react';
import {useTranslations} from 'next-intl';
import {saveCoupon} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';

export type CouponRow = {id: string; code: string; kind: string; value: number; minimum_cents: number; usage_limit: number | null; starts_at: string; ends_at: string | null; active: boolean; once_per_customer?: boolean; note?: string | null};

const localDay = (iso: string | null) => iso ? new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Istanbul'}).format(new Date(iso)) : '';
/** Readable code without look-alike characters (no 0/O, 1/I). */
const randomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n % 32]).join('');

export function CouponForm({coupon}: {coupon?: CouponRow}) {
  const t = useTranslations('AdminShell'), [state, action] = useActionState(saveCoupon, {message: '', ok: false});
  const [code, setCode] = useState(coupon?.code ?? ''), [kind, setKind] = useState(coupon?.kind ?? 'percent');
  const uid = coupon?.id ?? 'new';
  return <form action={action} className="admin-form-grid">
    {coupon && <input type="hidden" name="id" value={coupon.id}/>}
    <label className="admin-field admin-span-2"><span>{t('coupon.code')}</span>
      <span className="admin-input-row"><input name="code" required value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} maxLength={32} minLength={3} autoComplete="off" spellCheck={false} className="admin-mono"/>
        <button type="button" className="button button-outline" onClick={() => setCode(randomCode())}>{t('coupon.generate')}</button></span>
      <small>{t('coupon.codeHint')}</small>
    </label>
    <fieldset className="admin-field admin-span-2"><legend>{t('coupon.kind')}</legend>
      <div className="admin-choice">{(['percent', 'fixed'] as const).map(k => <label key={k}><input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)}/>{t(`coupon.kinds.${k}`)}</label>)}</div>
    </fieldset>
    <label className="admin-field"><span>{t(kind === 'percent' ? 'coupon.percent' : 'coupon.amount')}</span>
      <span className="admin-affix"><input name="value" required inputMode="decimal" defaultValue={coupon ? (coupon.kind === 'percent' ? coupon.value : coupon.value / 100) : ''} key={kind}/><i>{kind === 'percent' ? '%' : '₺'}</i></span></label>
    <label className="admin-field"><span>{t('coupon.minimum')}</span>
      <span className="admin-affix"><input name="minimum" inputMode="decimal" defaultValue={coupon?.minimum_cents ? coupon.minimum_cents / 100 : ''} placeholder="0"/><i>₺</i></span></label>
    <label className="admin-field"><span>{t('coupon.starts')}</span><input type="date" name="starts" defaultValue={localDay(coupon?.starts_at ?? null)}/></label>
    <label className="admin-field"><span>{t('coupon.ends')}</span><input type="date" name="ends" defaultValue={localDay(coupon?.ends_at ?? null)}/><small>{t('coupon.endsHint')}</small></label>
    <label className="admin-field"><span>{t('coupon.limit')}</span><input name="limit" inputMode="numeric" defaultValue={coupon?.usage_limit ?? ''} placeholder={t('coupon.unlimited')}/></label>
    <label className="admin-field"><span>{t('coupon.note')}</span><input name="note" maxLength={200} defaultValue={coupon?.note ?? ''} placeholder={t('coupon.notePlaceholder')}/></label>
    <div className="admin-span-2 admin-checks">
      <label className="admin-switch"><input type="checkbox" name="once" defaultChecked={coupon?.once_per_customer ?? false} id={`once-${uid}`}/><span aria-hidden="true"/>{t('coupon.once')}</label>
      <label className="admin-switch"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true}/><span aria-hidden="true"/>{t('coupon.active')}</label>
    </div>
    <div className="admin-span-2 admin-form-foot">
      <AdminSubmit label={t(coupon ? 'coupon.save' : 'coupon.create')} pendingLabel={t('saving')}/>
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
    </div>
  </form>;
}
