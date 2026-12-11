'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {updateProduct} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';

type Props={
 product:{id:string;sku:string;kind:string;price_cents:number;status:string;compare_at_price_cents?:number|null;bestseller_pinned?:boolean;store_product_translations:{locale:string;name:string;summary:string;description:string}[];store_product_categories:{category_id:string}[]};
 categories:{id:string;name:string}[];
};
export function ProductRowForm({product,categories}:Props) {
 const t=useTranslations('Admin');
 const [state,action]=useActionState(updateProduct,{message:'',ok:false});
 return <form action={action} className="admin-product-form">
  <input type="hidden" name="id" value={product.id}/>
  <div className="admin-product-names"><label>{t('productName')}<input name="name" type="text" maxLength={160} required defaultValue={product.store_product_translations.find(row=>row.locale==='tr')?.name??product.store_product_translations[0]?.name??''}/></label><label>{t('productNameEn')}<input name="nameEn" type="text" maxLength={160} defaultValue={product.store_product_translations.find(row=>row.locale==='en')?.name??''} placeholder={t('nameEnHint')}/></label></div>
  <div className="admin-product-content">
   <label>{t('productCode')}<input name="sku" type="text" maxLength={80} required defaultValue={product.sku}/><small>{t('productCodeHint')}</small></label>
   <details><summary>{t('editContent')}</summary><div className="admin-content-fields">{(['tr','en'] as const).map(locale=>{const row=product.store_product_translations.find(item=>item.locale===locale);return <fieldset key={locale}><legend>{t(locale==='tr'?'contentTr':'contentEn')}</legend><label>{t('productSummary')}<textarea name={locale==='tr'?'summary':'summaryEn'} rows={3} maxLength={10000} defaultValue={row?.summary??''}/></label><label>{t('productDescription')}<textarea name={locale==='tr'?'description':'descriptionEn'} rows={6} maxLength={10000} defaultValue={row?.description??''}/></label></fieldset>;})}</div></details>
  </div>
  <label>{t('price')}<input name="price" type="number" min="0" max="9999999" step="0.01" defaultValue={product.price_cents/100} required/></label>
  {/* Shown only once the merchandising migration has added these columns. */}
  {'compare_at_price_cents' in product&&<><input type="hidden" name="merch" value="1"/><label>{t('compareAtPrice')}<input name="compareAt" type="number" min="0" max="9999999" step="0.01" defaultValue={product.compare_at_price_cents?product.compare_at_price_cents/100:''} placeholder={t('compareAtPlaceholder')}/><small>{t('compareAtHint')}</small></label><label className="admin-check"><input type="checkbox" name="pinned" defaultChecked={product.bestseller_pinned??false}/>{t('bestsellerPinned')}</label></>}
  <label>{t('kind')}<select name="kind" defaultValue={product.kind}>{(['standard','gift','addon'] as const).map(k=><option key={k} value={k}>{t(k)}</option>)}</select></label>
  <label>{t('status')}<select name="status" defaultValue={product.status}>{['draft','active','archived'].map(s=><option key={s} value={s}>{t(s)}</option>)}</select></label>
  <AdminSubmit label={t('save')} pendingLabel={t('pending')}/>
  <details className="admin-product-categories">
   <summary>{t('categories')}</summary>
   <fieldset><legend className="sr-only">{t('categories')}</legend><p>{t('categoryHint')}</p><div>{categories.map(c=><label key={c.id}><input type="checkbox" name="categories" value={c.id} defaultChecked={product.store_product_categories.some(x=>x.category_id===c.id)}/>{c.name}</label>)}</div></fieldset>
  </details>
  {state.message&&<p className="admin-product-feedback" role={state.ok?'status':'alert'}>{state.message}</p>}
 </form>;
}
