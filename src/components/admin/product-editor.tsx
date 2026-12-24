'use client';
import {CompositionFields} from './composition-fields';
import type {CompositionOptions} from '@/lib/commerce/composition';
import {useActionState, useRef, useState, useTransition} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {suggestSku, updateProduct} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';
import {AdminIcon, type AdminIconName} from './admin-nav';
import {vatIncluded, vatPresets} from '@/lib/commerce/payment';
import type {ProductFacts} from '@/lib/commerce/product-facts';
import {AllergenFields, MeasureFields} from './product-facts-fields';
import {productSlug} from '@/lib/commerce/product-input';

/** Card title with its icon, so each section is recognisable at a glance. */
function Head({id, icon, title, intro, children}: {id: string; icon: AdminIconName; title: string; intro?: string; children?: React.ReactNode}) {
  return <header className="admin-card-head pe-head">
    <div className="pe-head-title"><span className="pe-icon"><AdminIcon name={icon}/></span><div><h2 id={id}>{title}</h2>{intro && <p className="admin-muted">{intro}</p>}</div></div>
    {children}
  </header>;
}
const statusIcon = {active: 'eye', draft: 'edit', archived: 'archive'} as const;

type Copy = {name: string; summary: string; description: string};
export type EditableProduct = {
  id: string; sku: string; kind: string; status: string; price: number; compareAt: number | null; pinned: boolean | null;
  copy: {tr: Copy; en: Copy}; categories: string[];
  /** Address of the English page; undefined hides the field until the English slug migration is applied. */
  slugEn?: string;
  /** Own VAT rate, null to follow the store; undefined hides the field until the VAT migration is applied. */
  vat?: number | null; storeVat: number;
  /** Measures and allergens; undefined hides both cards until the facts migration is applied. */
  facts?: ProductFacts;
};
const statuses = ['active', 'draft', 'archived'] as const, kinds = ['standard', 'gift', 'addon'] as const;

/**
 * The product page's main form: copy in two languages, price, status and organisation. Photos sit between these
 * cards (passed in as `gallery` and `flavors`) but save on their own, because they upload files.
 */
export function ProductEditor({product, categories, gallery, flavors, options}: {options:CompositionOptions; product: EditableProduct; categories: {id: string; name: string}[]; gallery: React.ReactNode; flavors?: React.ReactNode}) {
  const t = useTranslations('Admin'), e = useTranslations('ProductEditor'), f = useTranslations('ProductFacts'), locale = useLocale();
  const [kind,setKind]=useState(product.kind);
  const [state, action] = useActionState(updateProduct, {message: '', ok: false});
  const [language, setLanguage] = useState<'tr' | 'en'>('tr'), [price, setPrice] = useState(String(product.price)), [compare, setCompare] = useState(product.compareAt ? String(product.compareAt) : '');
  const [sku, setSku] = useState(product.sku), [generating, startGenerating] = useTransition(), nameRef = useRef(product.copy.tr.name);
  const [status, setStatus] = useState(product.status), [vat, setVat] = useState(product.vat === null || product.vat === undefined ? '' : String(product.vat));
  const rate = vat === '' ? product.storeVat : Number(vat), vatCents = vatIncluded(Math.round(Number(price) * 100), rate);
  const discount = Number(compare) > Number(price) && Number(price) > 0 ? Math.round((1 - Number(price) / Number(compare)) * 100) : 0;
  const tl = (value: number) => new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {style: 'currency', currency: 'TRY', maximumFractionDigits: 2}).format(value);

  return <form action={action} className="product-editor" onInvalidCapture={event => {const field = (event.target as HTMLInputElement).name; if (/En$/.test(field)) setLanguage('en'); else if (/^(name|summary|description)$/.test(field)) setLanguage('tr');}}>
    <input type="hidden" name="id" value={product.id}/>
    <div className="product-editor-main">
      <section className="admin-card product-editor-card" aria-labelledby="pe-copy">
        <Head id="pe-copy" icon="text" title={e('copyTitle')} intro={e('copyIntro')}>
          <div className="pe-languages" role="tablist" aria-label={e('language')}>
            {(['tr', 'en'] as const).map(code => <button key={code} type="button" role="tab" aria-selected={language === code} onClick={() => setLanguage(code)}>{code === 'tr' ? 'Türkçe' : 'English'}</button>)}
          </div>
        </Head>
        {(['tr', 'en'] as const).map(code => {
          const copy = product.copy[code], suffix = code === 'tr' ? '' : 'En';
          return <div key={code} className="pe-copy" hidden={language !== code} role="tabpanel">
            <label className="admin-field"><span>{e('name')}</span><input name={`name${suffix}`} defaultValue={copy.name} onChange={code === 'tr' ? event => {nameRef.current = event.currentTarget.value;} : undefined} maxLength={160} required={code === 'tr'} placeholder={code === 'en' ? t('nameEnHint') : undefined}/></label>
            {code === 'en' && product.slugEn !== undefined && <label className="admin-field"><span>{e('slugEn')}</span><input name="slugEn" defaultValue={product.slugEn} maxLength={100} spellCheck={false} autoCapitalize="none" placeholder={productSlug(product.copy.en.name || product.copy.tr.name)}/><small>{e('slugEnHint')}</small></label>}
            <label className="admin-field"><span>{t('productSummary')}</span><textarea name={`summary${suffix}`} defaultValue={copy.summary} rows={3} maxLength={10000}/><small>{e('summaryHint')}</small></label>
            <label className="admin-field"><span>{t('productDescription')}</span><textarea name={`description${suffix}`} defaultValue={copy.description} rows={8} maxLength={10000}/></label>
          </div>;
        })}
      </section>

      <CompositionFields options={options} kind={kind}/>
      <section className="admin-card product-editor-card" id="photos"  aria-labelledby="pe-photos">
        <Head id="pe-photos" icon="photo" title={e('photosTitle')} intro={e('photosIntro')}/>
        {gallery}
      </section>

      {flavors && <section className="admin-card product-editor-card" id="flavors" aria-labelledby="pe-flavors">
        <Head id="pe-flavors" icon="star" title={e('flavorsTitle')} intro={e('flavorsIntro')}/>
        {flavors}
      </section>}

      <section className="admin-card product-editor-card" aria-labelledby="pe-price">
        <Head id="pe-price" icon="tag" title={e('priceTitle')}/>
        <div className="admin-form-grid">
          <label className="admin-field"><span>{e('price')}</span><span className="pe-money"><input name="price" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={price} onChange={event => setPrice(event.currentTarget.value)} required/><i>TL</i></span></label>
          {product.pinned !== null && <label className="admin-field"><span>{e('compareAt')}</span><span className="pe-money"><input name="compareAt" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={compare} onChange={event => setCompare(event.currentTarget.value)} placeholder={t('compareAtPlaceholder')}/><i>TL</i></span></label>}
        </div>
        {product.pinned !== null && <p className="pe-price-preview" data-sale={discount ? '' : undefined}>
          {discount ? <>{e('salePreview')} <s>{tl(Number(compare))}</s> <strong>{tl(Number(price))}</strong> <span>−%{discount}</span></> : t('compareAtHint')}
        </p>}
        {product.vat !== undefined && <div className="pe-vat">
          <label className="admin-field"><span>{e('vat')}</span>
            <select name="vat" value={vat} onChange={event => setVat(event.currentTarget.value)}>
              <option value="">{e('vatStore', {rate: product.storeVat})}</option>
              {[...new Set([...vatPresets, ...(vat === '' ? [] : [Number(vat)])])].sort((a, b) => a - b).map(value => <option key={value} value={value}>%{value}</option>)}
            </select>
            <small>{e('vatHint')}</small>
          </label>
          <p className="pe-vat-sum">{e('vatIncluded', {vat: tl(vatCents / 100), rate})}</p>
        </div>}
      </section>

      {product.facts && <>
        <section className="admin-card product-editor-card" aria-labelledby="pe-measures">
          <Head id="pe-measures" icon="ruler" title={f('measuresTitle')} intro={f('measuresIntro')}/>
          <MeasureFields facts={product.facts}/>
        </section>
        <section className="admin-card product-editor-card" aria-labelledby="pe-allergens">
          <Head id="pe-allergens" icon="wheat" title={f('allergensTitle')} intro={f('allergensIntro')}/>
          <AllergenFields facts={product.facts}/>
        </section>
      </>}
    </div>

    <aside className="product-editor-side">
      <section className="admin-card product-editor-card" aria-labelledby="pe-status">
        <Head id="pe-status" icon="check" title={t('status')}/>
        <div className="pe-status" role="radiogroup" aria-labelledby="pe-status">
          {statuses.map(value => <label key={value} data-state={value}><input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)}/><span className="pe-status-icon"><AdminIcon name={statusIcon[value]}/></span><span>{t(value)}</span><small>{e(`statusHint.${value}`)}</small></label>)}
        </div>
        <label className="admin-field"><span>{t('kind')}</span><select name="kind" value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(kind => <option key={kind} value={kind}>{t(kind)}</option>)}</select></label>
      </section>

      <section className="admin-card product-editor-card" aria-labelledby="pe-organise">
        <Head id="pe-organise" icon="folder" title={e('organiseTitle')}/>
        <div className="admin-field pe-sku">
          <label htmlFor="pe-sku-input">{e('sku')}</label>
          <div className="pe-sku-row">
            <input id="pe-sku-input" name="sku" value={sku} onChange={event => setSku(event.currentTarget.value.toUpperCase())} maxLength={80} required spellCheck={false} autoCapitalize="characters"/>
            <button type="button" className="admin-icon-button" disabled={generating} aria-label={e('skuGenerate')} title={e('skuGenerate')}
              onClick={() => startGenerating(async () => {const next = await suggestSku(nameRef.current); if (next) setSku(next);})}><AdminIcon name="refresh"/></button>
          </div>
          <small>{t('productCodeHint')} {e('skuHint')}</small>
        </div>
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
