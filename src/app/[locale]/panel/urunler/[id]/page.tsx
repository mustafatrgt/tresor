import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/panel-navigation';
import {Link as ShopLink} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {staffSession} from '@/lib/supabase/server';
import {products, productImageUrl} from '@/lib/catalog';
import {AdminPageHeader} from '@/components/admin/page-header';
import {restoreProduct, trashProduct} from '../actions';
import {AdminIcon} from '@/components/admin/admin-nav';
import {ProductEditor} from '@/components/admin/product-editor';
import {ProductGallery} from '@/components/admin/product-gallery';
import {ProductFlavors} from '@/components/admin/product-flavors';
import {readFlavors} from '@/lib/commerce/product-flavors';
import {readFacts} from '@/lib/commerce/product-facts';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** One product, edited on its own page: copy, photos, price, status and organisation. */
export default async function ProductEditPage({params, searchParams}: PageProps<'/[locale]/panel/urunler/[id]'>) {
  const {locale, id} = await params;
  const created = (await searchParams).created === '1';
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session || !session.can('catalog.edit')) return redirect({href: '/panel/urunler', locale});
  const [t, s, e, x] = await Promise.all([getTranslations('Admin'), getTranslations('AdminShell'), getTranslations('ProductEditor'), getTranslations('ProductTrash')]);
  const [productResult, categoryResult, settingsResult] = await Promise.all([
    session.client.from('store_products').select('*,store_product_translations(*),store_product_categories(category_id),store_product_media(path,position)').eq('id', id).maybeSingle(),
    session.client.from('store_categories').select('id,name').order('position'),
    session.client.from('store_settings').select('*').maybeSingle()
  ]);
  if (productResult.error || categoryResult.error) return <><AdminPageHeader title={s('products')}/><p className="notice" role="alert">{t('loadError')}</p></>;
  const product = productResult.data;
  if (!product) notFound();

  const copy = (code: 'tr' | 'en') => {const row = product.store_product_translations.find(r => r.locale === code); return {name: row?.name ?? '', summary: row?.summary ?? '', description: row?.description ?? ''};};
  const name = copy(locale === 'en' ? 'en' : 'tr').name || copy('tr').name || product.id;
  // The English address, or undefined (field hidden) while the database has no English slug column yet.
  const english = product.store_product_translations.find(r => r.locale === 'en'), slugEn = english && 'slug' in english ? english.slug ?? '' : undefined;
  const media = [...product.store_product_media].sort((a, b) => a.position - b.position);
  // Products from the original catalogue may still show photos from the code until the first upload.
  const view = product.presentation && typeof product.presentation === 'object' && !Array.isArray(product.presentation) ? product.presentation : {};
  const old = products.find(row => row.id === id), legacy = media.length ? [] : old?.gallery.length ? [...old.gallery] : typeof view.image === 'string' ? [view.image] : old?.image ? [old.image] : [];
  const categories = categoryResult.data.map(category => {const names = category.name as Record<string, string>; return {id: category.id, name: names[locale] ?? names.tr ?? category.id};});
  const merch = 'compare_at_price_cents' in product, trashed = Boolean(product.deleted_at);

  return <>
    <AdminPageHeader
      section={<Link href="/panel/urunler" className="pe-back"><AdminIcon name="chevronLeft"/>{s('products')}</Link>}
      title={<span className="pe-title">{name}{product.deleted_at ? <span className="admin-badge admin-badge-trash">{x('badge')}</span> : <span className={`admin-badge admin-badge-${product.status}`}>{t(product.status)}</span>}</span>}
      intro={e('intro', {sku: product.sku})}
      actions={<>
        {product.status === 'active' && <ShopLink href={productHref({slug: product.slug, slugEn}, locale)} target="_blank" className="button button-outline"><AdminIcon name="store"/>{e('viewInStore')}</ShopLink>}
        {!trashed && <form action={trashProduct}><input type="hidden" name="id" value={product.id}/><button className="button button-outline pl-danger-outline" title={x('trashHint')}><AdminIcon name="trash"/>{x('trash')}</button></form>}
      </>}/>
    {created && <p className="admin-flash" role="status">{t('created')}</p>}
    {trashed && <div className="notice pe-trashed" role="status"><span>{x('inTrash')}</span>
      <form action={restoreProduct}><input type="hidden" name="id" value={product.id}/><button className="button button-outline"><AdminIcon name="refresh"/>{x('restore')}</button></form>
      <Link href={{pathname: '/panel/urunler', query: {status: 'trash', confirm: product.id}}} className="text-link">{x('purge')}</Link>
    </div>}
    <ProductEditor
      product={{id: product.id, sku: product.sku, kind: product.kind, status: product.status, price: product.price_cents / 100,
        compareAt: merch && product.compare_at_price_cents ? product.compare_at_price_cents / 100 : null, pinned: merch ? product.bestseller_pinned ?? false : null,
        copy: {tr: copy('tr'), en: copy('en')}, slugEn, categories: product.store_product_categories.map(row => row.category_id),
        vat: 'vat_rate' in product ? product.vat_rate ?? null : undefined, facts: 'facts' in product ? readFacts(product.facts) : undefined, storeVat: settingsResult.data && 'vat_rate' in settingsResult.data ? settingsResult.data.vat_rate : 20}}
      categories={categories}
      flavors={'flavors' in product ? <ProductFlavors id={product.id} flavors={readFlavors(product.flavors).map(flavor => ({...flavor, src: flavor.image ? productImageUrl(flavor.image) : null}))}/> : undefined}
      gallery={<ProductGallery id={product.id} name={name} photos={media.map(row => ({url: row.path, src: productImageUrl(row.path)}))} legacy={legacy.map(productImageUrl)}/>}/>
  </>;
}
