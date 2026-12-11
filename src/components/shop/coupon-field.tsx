'use client';
import {useState, useTransition} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import {Icon} from '@/components/ui';
import {checkCoupon} from '@/app/[locale]/odeme/actions';
import {useCart} from './cart-provider';

/** Discount code entry for the bag and checkout. The order is checked again when it is placed. */
export function CouponField({subtotal}: {subtotal: number}) {
  const {coupon, setCoupon} = useCart(), t = useTranslations('Coupon'), locale = useLocale();
  const [code, setCode] = useState(''), [error, setError] = useState(''), [pending, start] = useTransition();
  if (coupon) return <div className="coupon-applied" role="status">
    <span><Icon name="check" width={14} height={14}/>{t('applied', {code: coupon.code})}</span>
    <button type="button" className="text-link" onClick={() => setCoupon(null)}>{t('remove')}</button>
    {subtotal < coupon.minimum && <p>{t('belowMinimum', {amount: money(coupon.minimum, locale)})}</p>}
  </div>;
  return <details className="coupon-field">
    <summary>{t('toggle')}</summary>
    <form onSubmit={event => {
      event.preventDefault(); setError('');
      start(async () => {
        const result = await checkCoupon(code, subtotal);
        if ('coupon' in result) { setCoupon(result.coupon); setCode(''); } else setError(result.error);
      });
    }}>
      <label className="sr-only" htmlFor="coupon-code">{t('label')}</label>
      <input id="coupon-code" value={code} onChange={event => setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} autoComplete="off" spellCheck={false} maxLength={32} placeholder={t('placeholder')} aria-invalid={Boolean(error)} aria-describedby={error ? 'coupon-error' : undefined}/>
      <button type="submit" className="button button-outline" disabled={pending || code.length < 3}>{pending ? t('checking') : t('apply')}</button>
    </form>
    {error && <p className="form-error" id="coupon-error" role="alert">{error}</p>}
  </details>;
}
