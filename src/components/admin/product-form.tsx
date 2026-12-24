'use client';
import {CompositionFields} from './composition-fields';
import type {CompositionOptions} from '@/lib/commerce/composition';
import {useActionState,useState} from 'react';
import {useTranslations} from 'next-intl';
import {createProduct} from '@/app/[locale]/panel/urun-ekle/actions';
import {AdminSubmit} from './submit';
import {AllergenFields, MeasureFields} from './product-facts-fields';
export function ProductForm({categories,options}:{options:CompositionOptions;categories:{id:string;name:string}[]}) {
 const t=useTranslations('ProductEditor'),f=useTranslations('ProductFacts');const [state,action]=useActionState(createProduct,{error:''});
 const [kind,setKind]=useState('standard');
 return <form action={action} className="product-editor">
 {state.error&&<p role="alert" className="notice">{state.error}</p>}
 <section className="editor-section"><h2>{t('basics')}</h2><div className="editor-grid"><label className="field">{t('name')}<input name="name" required maxLength={160}/></label><label className="field">{t('price')}<input name="price" inputMode="decimal" required placeholder="1299"/></label></div><label className="field">{t('summary')}<input name="summary" maxLength={240}/></label><label className="field">{t('description')}<textarea name="description" rows={6} maxLength={10000}/></label><div className="editor-grid"><label className="field">{t('kind')}<select name="kind" value={kind} onChange={e=>setKind(e.target.value)}><option value="standard">{t('standard')}</option><option value="gift">{t('gift')}</option><option value="addon">{t('addon')}</option></select></label><label className="field">{t('status')}<select name="status" defaultValue="draft"><option value="draft">{t('draft')}</option><option value="active">{t('active')}</option></select></label></div><p className="muted">{t('publishHint')}</p></section>
 <section className="editor-section"><h2>{t('images')}</h2><label className="field">{t('upload')}<input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple/></label><p className="muted">{t('imageHint')}</p></section>
 <div style={{gridColumn:'1 / -1',minWidth:0}}><CompositionFields options={options} kind={kind}/></div>
 <section className="editor-section"><h2>{t('categories')}</h2><div className="editor-categories">{categories.map(c=><label key={c.id}><input type="checkbox" name="categories" value={c.id}/><span>{c.name}</span></label>)}</div></section>
 <section className="editor-section"><h2>{f('measuresTitle')}</h2><p className="muted">{f('measuresIntro')}</p><MeasureFields facts={{}}/></section>
 <section className="editor-section"><h2>{f('allergensTitle')}</h2><p className="muted">{f('allergensIntro')}</p><AllergenFields facts={{}}/></section>
 <details className="editor-section"><summary>{t('english')}</summary><p className="muted">{t('englishHint')}</p><label className="field">{t('nameEn')}<input name="nameEn" maxLength={160}/></label><label className="field">{t('summaryEn')}<input name="summaryEn" maxLength={240}/></label><label className="field">{t('descriptionEn')}<textarea name="descriptionEn" rows={5} maxLength={10000}/></label></details>
 <details className="editor-section"><summary>{t('advanced')}</summary><label className="field">{t('slug')}<input name="slug" maxLength={100}/></label><label className="field">{t('slugEn')}<input name="slugEn" maxLength={100}/></label><label className="field">{t('sku')}<input name="sku" maxLength={100}/></label><p className="muted">{t('automatic')}</p></details>
 <div className="editor-save"><AdminSubmit label={t('save')} pendingLabel={t('pending')}/><p>{t('saveHint')}</p></div>
 </form>;
}
