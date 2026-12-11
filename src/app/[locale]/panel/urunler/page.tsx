import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {adminProductImage} from '@/lib/admin/product-image';
import {ProductRowForm} from '@/components/admin/product-row-form';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const statuses = ['active', 'draft', 'archived'] as const;

export default async function ProductsPage({params, searchParams}: PageProps<'/[locale]/panel/urunler'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const t = await getTranslations('Admin'), s = await getTranslations('AdminShell'), media = await getTranslations('ProductMedia');
  const query = await searchParams, raw = (key: string) => typeof query[key] === 'string' ? query[key] as string : '';
  const status = statuses.find(value => value === raw('status')) ?? '', search = raw('q').trim().slice(0, 80);

  const [productResult, categoryResult] = await Promise.all([
    session.client.from('store_products').select('*,store_product_translations(locale,name,summary,description),store_product_categories(category_id),store_product_media(path,position)').order('created_at', {ascending: false}),
    session.client.from('store_categories').select('id,name').order('position')
  ]);
  if (productResult.error || categoryResult.error) return <><AdminPageHeader title={s('products')}/><p className="notice" role="alert">{t('loadError')}</p></>;

  const canEdit = session.can('catalog.edit');
  const categories = categoryResult.data.map(category => {const names = category.name as Record<string, string>; return {id: category.id, name: names[locale] ?? names.tr ?? category.id};});
  const all = productResult.data;
  const nameOf = (product: (typeof all)[number]) => product.store_product_translations.find(row => row.locale === locale)?.name ?? product.store_product_translations[0]?.name ?? product.id;
  const needle = search.toLocaleLowerCase(locale);
  const shown = all.filter(product => (!status || product.status === status) && (!needle || [nameOf(product), product.sku, product.id].some(value => value.toLocaleLowerCase(locale).includes(needle))));
  const href = (next: string) => {const params = new URLSearchParams(); if (next) params.set('status', next); if (search) params.set('q', search); const text = params.toString(); return text ? `/panel/urunler?${text}` : '/panel/urunler';};

  return <>
    <AdminPageHeader section={s('groupCatalog')} title={s('products')} intro={s('productsIntro')} actions={canEdit && <Link href="/panel/urun-ekle" className="button"><AdminIcon name="newProduct"/>{s('newProduct')}</Link>}/>
    <div className="admin-toolbar">
      <nav className="admin-segments" aria-label={s('filterLabel')}>
        {(['', ...statuses] as const).map(value => <Link key={value || 'all'} href={href(value)} aria-current={status === value ? 'page' : undefined}>
          {value ? t(value) : s('filterAll')}<span>{value ? all.filter(product => product.status === value).length : all.length}</span>
        </Link>)}
      </nav>
      <form method="get" className="admin-search" role="search">
        {status && <input type="hidden" name="status" value={status}/>}
        <label className="sr-only" htmlFor="product-search">{s('searchLabel')}</label>
        <input id="product-search" name="q" type="search" defaultValue={search} placeholder={s('searchPlaceholder')} maxLength={80}/>
        <button className="button button-outline">{s('search')}</button>
        {search && <Link href={href(status)} className="text-link">{s('clear')}</Link>}
      </form>
    </div>
    {shown.length ? <div className="admin-products">
      <div className="admin-products-head" aria-hidden="true"><span/><span>{s('products')}</span><span>{t('price')}</span><span>{t('status')}</span><span>{t('categories')}</span><span/></div>
      {shown.map(product => {
        const image = adminProductImage(product);
        return <details key={product.id} className="admin-product" open={shown.length === 1}>
          <summary>
            <span className="admin-thumb">{image && <Image src={image} alt="" fill sizes="52px"/>}</span>
            <span className="admin-product-title"><strong>{nameOf(product)}</strong><small>{product.sku}</small></span>
            <span className="admin-num">{money(product.price_cents, locale)}</span>
            <span><span className={`admin-badge admin-badge-${product.status}`}>{t(product.status)}</span></span>
            <span className="admin-muted">{s('categoryCount', {count: product.store_product_categories.length})}</span>
            <span className="admin-chevron" aria-hidden="true"/>
          </summary>
          <div className="admin-product-body">
            {canEdit ? <>
              <ProductRowForm product={product} categories={categories}/>
              <Link className="text-link" href={`/panel/urunler/${product.id}/gorseller`}>{media('edit')} →</Link>
            </> : <p>{money(product.price_cents, locale)} · {t(product.status)}</p>}
          </div>
        </details>;
      })}
    </div> : <p className="admin-empty admin-card">{s('noResults')}</p>}
  </>;
}
