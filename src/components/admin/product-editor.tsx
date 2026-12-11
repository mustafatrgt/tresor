'use client';
import {useActionState, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {updateProduct} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';

type Copy = {name: string; summary: string; description: string};
export type EditableProduct = {
  id: string; sku: string; kind: string; status: string; price: number; compareAt: number | null; pinned: boolean | null;
  copy: {tr: Copy; en: Copy}; categories: string[];
};
const statuses = ['active', 'draft', 'archived'] as const, kinds = ['standard', 'gift', 'addon'] as const;

/**
 * The product page's main form: copy in two languages, price, status and organisation. Photos sit between these
 * cards (passed in as `gallery`) but save on their own, because they upload files.
 */
export function ProductEditor({product, categories, gallery}: {product: EditableProduct; categories: {id: string; name: string}[]; gallery: React.ReactNode}) {
  const t = useTranslations('Admin'), e = useTranslations('ProductEditor'), locale = useLocale();
  const [state, action] = useActionState(updateProduct, {message: '', ok: false});
  const [language, setLanguage] = useState<'tr' | 'en'>('tr'), [price, setPrice] = useState(String(product.price)), [compare, setCompare] = useState(product.compareAt ? String(product.compareAt) : '');
  const [status, setStatus] = useState(product.status);
  const discount = Number(compare) > Number(price) && Number(price) > 0 ? Math.round((1 - Number(price) / Number(compare)) * 100) : 0;
  const tl = (value: number) => new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {style: 'currency', currency: 'TRY', maximumFractionDigits: 2}).format(value);

  return <form action={action} className="product-editor" onInvalidCapture={event => {const field = (event.target as HTMLInputElement).name; if (/En$/.test(field)) setLanguage('en'); else if (/^(name|summary|description)$/.test(field)) setLanguage('tr');}}>
    <input type="hidden" name="id" value={product.id}/>
    <div className="product-editor-main">
      <section className="admin-card product-editor-card" aria-labelledby="pe-copy">
        <header className="admin-card-head">
          <div><h2 id="pe-copy">{e('copyTitle')}</h2><p className="admin-muted">{e('copyIntro')}</p></div>
          <div className="pe-languages" role="tablist" aria-label={e('language')}>
            {(['tr', 'en'] as const).map(code => <button key={code} type="button" role="tab" aria-selected={language === code} onClick={() => setLanguage(code)}>{code === 'tr' ? 'Türkçe' : 'English'}</button>)}
          </div>
        </header>
        {(['tr', 'en'] as const).map(code => {
          const copy = product.copy[code], suffix = code === 'tr' ? '' : 'En';
          return <div key={code} className="pe-copy" hidden={language !== code} role="tabpanel">
            <label className="admin-field"><span>{e('name')}</span><input name={`name${suffix}`} defaultValue={copy.name} maxLength={160} required={code === 'tr'} placeholder={code === 'en' ? t('nameEnHint') : undefined}/></label>
            <label className="admin-field"><span>{t('productSummary')}</span><textarea name={`summary${suffix}`} defaultValue={copy.summary} rows={3} maxLength={10000}/><small>{e('summaryHint')}</small></label>
            <label className="admin-field"><span>{t('productDescription')}</span><textarea name={`description${suffix}`} defaultValue={copy.description} rows={8} maxLength={10000}/></label>
          </div>;
        })}
      </section>

      <section className="admin-card product-editor-card" id="photos" aria-labelledby="pe-photos">
        <header className="admin-card-head"><div><h2 id="pe-photos">{e('photosTitle')}</h2><p className="admin-muted">{e('photosIntro')}</p></div></header>
        {gallery}
      </section>

      <section className="admin-card product-editor-card" aria-labelledby="pe-price">
        <header className="admin-card-head"><div><h2 id="pe-price">{e('priceTitle')}</h2></div></header>
        <div className="admin-form-grid">
          <label className="admin-field"><span>{e('price')}</span><span className="pe-money"><input name="price" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={price} onChange={event => setPrice(event.currentTarget.value)} required/><i>TL</i></span></label>
          {product.pinned !== null && <label className="admin-field"><span>{e('compareAt')}</span><span className="pe-money"><input name="compareAt" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={compare} onChange={event => setCompare(event.currentTarget.value)} placeholder={t('compareAtPlaceholder')}/><i>TL</i></span></label>}
        </div>
        {product.pinned !== null && <p className="pe-price-preview" data-sale={discount ? '' : undefined}>
          {discount ? <>{e('salePreview')} <s>{tl(Number(compare))}</s> <strong>{tl(Number(price))}</strong> <span>−%{discount}</span></> : t('compareAtHint')}
        </p>}
      </section>
    </div>

    <aside className="product-editor-side">
      <section className="admin-card product-editor-card" aria-labelledby="pe-status">
        <header className="admin-card-head"><h2 id="pe-status">{t('status')}</h2></header>
        <div className="pe-status" role="radiogroup" aria-labelledby="pe-status">
          {statuses.map(value => <label key={value} data-state={value}><input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)}/><span>{t(value)}</span><small>{e(`statusHint.${value}`)}</small></label>)}
        </div>
        <label className="admin-field"><span>{t('kind')}</span><select name="kind" defaultValue={product.kind}>{kinds.map(kind => <option key={kind} value={kind}>{t(kind)}</option>)}</select></label>
      </section>

      <section className="admin-card product-editor-card" aria-labelledby="pe-organise">
        <header className="admin-card-head"><h2 id="pe-organise">{e('organiseTitle')}</h2></header>
        <label className="admin-field"><span>{e('sku')}</span><input name="sku" defaultValue={product.sku} maxLength={80} required spellCheck={false}/><small>{t('productCodeHint')}</small></label>
        <fieldset className="admin-field pe-categories"><legend>{t('categories')}</legend>
          <div>{categories.map(category => <label key={category.id}><input type="checkbox" name="categories" value={category.id} defaultChecked={product.categories.includes(category.id)}/><span>{category.name}</span></label>)}</div>
        </fieldset>
        {product.pinned !== null && <>
          <input type="hidden" name="merch" value="1"/>
          <label className="settings-switch pe-switch"><span className="settings-switch-text"><strong>{e('bestseller')}</strong><small>{e('bestsellerHint')}</small></span><input type="checkbox" role="switch" name="pinned" defaultChecked={product.pinned}/><span className="settings-switch-track" aria-hidden="true"/></label>
        </>}
      </section>
    </aside>

    <div className="settings-bar product-editor-bar">
      {state.message ? <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p> : <p className="admin-muted">{e('saveHint')}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('pending')}/>
    </div>
  </form>;
}
