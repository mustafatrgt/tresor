'use client';
import {useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {useCart} from './cart-provider';
import {EmptyBag, OrderSummary} from './cart-view';
import {Link} from '@/i18n/navigation';
import {cartTotal} from '@/lib/cart';
import {money} from '@/lib/catalog';
import {localDate, testReceipt, validPhone, type TestReceipt} from '@/lib/checkout';
import {Divider, Icon} from '@/components/ui';
export function Checkout() {
 const {items, ready, clear,catalogue} = useCart(); const t = useTranslations('Checkout'); const c = useTranslations('Cart'); const locale = useLocale();
 const [scenario, setScenario] = useState('approved'); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [receipt, setReceipt] = useState<TestReceipt | null>(null); const submitLock = useRef(false); const result = useRef<HTMLDivElement>(null); const today = localDate();
 async function submit(event: React.FormEvent<HTMLFormElement>) {
   event.preventDefault(); if (submitLock.current) return; setError('');
   const data = new FormData(event.currentTarget);
   if (!validPhone(String(data.get('phone')))) {setError(t('phoneError')); return;}
   if (String(data.get('date')) < localDate()) {setError(t('dateError')); return;}
   submitLock.current = true; setBusy(true);
   await new Promise(resolve => setTimeout(resolve, 650));
   if (scenario === 'declined') setError(t('failed'));
   else {setReceipt(testReceipt(cartTotal(items,catalogue), items.reduce((n, i) => n + i.quantity, 0))); clear(); requestAnimationFrame(() => result.current?.focus());}
   setBusy(false); submitLock.current = false;
 }
 if (!ready) return <p role="status">{c('load')}</p>;
 if (receipt) return <div className="receipt empty-state" ref={result} tabIndex={-1}><Icon name="gift"/><span className="eyebrow">{t('unavailable')}</span><h2>{t('success')}</h2><p>{t('successText')}</p><Divider/><dl><dt>{t('reference')}</dt><dd>{receipt.reference}</dd><dt>{t('paid')}</dt><dd>{money(receipt.total, locale)}</dd></dl><Link href="/koleksiyonlar" className="button">{t('again')}<Icon name="arrow"/></Link></div>;
 if (!items.length) return <EmptyBag/>;
 return <><Link href="/sepet" className="text-link">← {t('back')}</Link><div className="test-banner"><Icon name="spark"/><div><strong>{t('unavailable')}</strong><p>{t('notice')}</p></div></div><div className="checkout-layout"><form onSubmit={submit} className="checkout-form"><fieldset disabled={busy}><legend><span>01</span>{t('delivery')}</legend><div className="form-grid"><label className="field"><span>{t('name')} *</span><input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label><label className="field"><span>{t('phone')} *</span><input name="phone" type="tel" autoComplete="tel" required maxLength={24}/></label><label className="field full-width"><span>{t('email')} *</span><input name="email" type="email" autoComplete="email" required maxLength={150}/></label><label className="field full-width"><span>{t('address')} *</span><textarea name="address" autoComplete="street-address" required minLength={10} maxLength={400} rows={3}/></label><label className="field"><span>{t('city')} *</span><input name="city" autoComplete="address-level1" required maxLength={80}/></label><label className="field"><span>{t('district')} *</span><input name="district" autoComplete="address-level2" required maxLength={80}/></label><label className="field full-width"><span>{t('date')} *</span><input name="date" type="date" min={today} required aria-describedby="date-hint"/><small id="date-hint">{t('dateHint')}</small></label></div><label className="checkbox-field"><input type="checkbox" name="gift" defaultChecked/>{t('gift')}</label></fieldset><fieldset disabled={busy}><legend><span>02</span>{t('payment')}</legend><p className="muted">{t('methodHint')}</p><div className="payment-options">{['approved', 'declined'].map(value => <label key={value} className="payment-choice"><input type="radio" name="scenario" value={value} checked={scenario === value} onChange={() => setScenario(value)}/><span>{t(value)}</span></label>)}</div></fieldset><p className="form-error" role="alert">{error}</p><button type="submit" disabled={busy} className="button checkout-submit">{busy ? t('processing') : t('review')}<Icon name="arrow"/></button><p className="field-hint">{t('privacy')} {t('testShipping')}</p></form><OrderSummary checkout/></div></>;
}
