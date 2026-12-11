'use client';
import {useActionState, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import {saveSet} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';

export type SetOption = {id: string; name: string; price: number; status: string};
export type SetRow = {id: string; product_id: string; name_tr: string; name_en: string; price_cents: number; active: boolean; featured: boolean; items: {addon_id: string; quantity: number}[]};

/** Set editor. Shows, while typing, what the parts cost separately and the saving the set gives. */
export function SetForm({set, mains, addons}: {set?: SetRow; mains: readonly SetOption[]; addons: readonly SetOption[]}) {
  const t = useTranslations('AdminShell'), locale = useLocale(), [state, action] = useActionState(saveSet, {message: '', ok: false});
  const [product, setProduct] = useState(set?.product_id ?? '');
  const [chosen, setChosen] = useState<Record<string, number>>(Object.fromEntries(set?.items.map(i => [i.addon_id, i.quantity]) ?? []));
  const [price, setPrice] = useState(set ? String(set.price_cents / 100) : '');
  const [nameTr, setNameTr] = useState(set?.name_tr ?? '');
  const main = mains.find(m => m.id === product);
  const parts = (main?.price ?? 0) + Object.entries(chosen).reduce((sum, [id, qty]) => sum + (addons.find(a => a.id === id)?.price ?? 0) * qty, 0);
  const cents = /^\d{1,7}(\.\d{1,2})?$/.test(price) ? Math.round(Number(price) * 100) : null;
  const saving = cents !== null && parts > 0 && cents < parts ? Math.round((1 - cents / parts) * 100) : null;
  const suggestion = main ? t('set.nameSuggestion', {name: main.name}) : '';
  const uid = set?.id ?? 'new';
  return <form action={action} className="admin-form-grid">
    {set && <input type="hidden" name="id" value={set.id}/>}
    <label className="admin-field admin-span-2"><span>{t('set.main')}</span>
      <select name="product" required value={product} onChange={e => setProduct(e.target.value)}>
        <option value="" disabled>{t('set.choose')}</option>
        {mains.map(m => <option key={m.id} value={m.id}>{m.name} — {money(m.price, locale)}{m.status !== 'active' ? ` (${t('set.notLive')})` : ''}</option>)}
      </select></label>
    <fieldset className="admin-field admin-span-2"><legend>{t('set.addons')}</legend>
      {addons.length ? <div className="admin-addon-picks">{addons.map(a => {
        const on = a.id in chosen;
        return <div key={a.id} className={on ? 'is-on' : undefined}>
          <label><input type="checkbox" name="addon" value={a.id} checked={on} onChange={() => setChosen(old => { const next = {...old}; if (on) delete next[a.id]; else next[a.id] = 1; return next; })}/>
            <span>{a.name}<small>{money(a.price, locale)}</small></span></label>
          {on && <label className="admin-qty"><span className="sr-only">{t('set.quantityOf', {name: a.name})}</span>
            <input type="number" name={`qty-${a.id}`} min={1} max={10} value={chosen[a.id]} onChange={e => setChosen(old => ({...old, [a.id]: Math.min(10, Math.max(1, Number(e.target.value) || 1))}))}/></label>}
        </div>;
      })}</div> : <p className="admin-muted">{t('set.noAddons')}</p>}
    </fieldset>
    <label className="admin-field"><span>{t('set.nameTr')}</span><input name="nameTr" required maxLength={160} value={nameTr} onChange={e => setNameTr(e.target.value)} placeholder={suggestion} onFocus={() => { if (!nameTr && suggestion) setNameTr(suggestion); }}/></label>
    <label className="admin-field"><span>{t('set.nameEn')}</span><input name="nameEn" maxLength={160} defaultValue={set?.name_en ?? ''} placeholder={t('set.nameEnHint')}/></label>
    <label className="admin-field"><span>{t('set.price')}</span><span className="admin-affix"><input name="price" required inputMode="decimal" value={price} onChange={e => setPrice(e.target.value.replace(',', '.'))}/><i>₺</i></span></label>
    <div className="admin-field admin-set-math" aria-live="polite">
      <span>{t('set.separately')}<strong>{money(parts, locale)}</strong></span>
      <span>{t('set.setPrice')}<strong>{cents !== null ? money(cents, locale) : '—'}</strong></span>
      <span className={saving ? 'is-good' : cents !== null && parts > 0 ? 'is-bad' : undefined}>{saving ? t('set.saving', {percent: saving}) : cents !== null && parts > 0 ? t('set.noSaving') : t('set.enterPrice')}</span>
    </div>
    <div className="admin-span-2 admin-checks">
      <label className="admin-switch"><input type="checkbox" name="active" defaultChecked={set?.active ?? true} id={`active-${uid}`}/><span aria-hidden="true"/>{t('set.active')}</label>
      <label className="admin-switch"><input type="checkbox" name="featured" defaultChecked={set?.featured ?? true}/><span aria-hidden="true"/>{t('set.featured')}</label>
    </div>
    <div className="admin-span-2 admin-form-foot">
      <AdminSubmit label={t(set ? 'set.save' : 'set.create')} pendingLabel={t('saving')}/>
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
    </div>
  </form>;
}
