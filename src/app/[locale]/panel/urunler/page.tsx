import Image from 'next/image';
import Form from 'next/form';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/panel-navigation';
import {Link as ShopLink} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {adminProductImage} from '@/lib/admin/product-image';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon, type AdminIconName} from '@/components/admin/admin-nav';
import {AutoSubmitSelect} from '@/components/admin/auto-submit-select';
import {purgeProduct, restoreProduct, trashProduct} from './actions';
import {BulkSelectAll, ProductBulkBar} from '@/components/admin/product-bulk';
import {bulkOps} from '@/lib/admin/product-bulk';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const statuses = ['active', 'draft', 'archived'] as const;
const sorts = ['newest', 'updated', 'name', 'priceHigh', 'priceLow'] as const;
const outcomes = ['trashed', 'restored', 'purged', 'bulk'] as const, problems = ['denied', 'inSet', 'pending', 'failed', 'invalid'] as const;
/** What a product needs before it looks finished in the shop, in the order the badges are shown. */
const checks = [['photo', 'photo'], ['category', 'folder'], ['description', 'text'], ['english', 'tag']] as const satisfies readonly (readonly [string, AdminIconName])[];
type Check = (typeof checks)[number][0];

export default async function ProductsPage({params, searchParams}: PageProps<'/[locale]/panel/urunler'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const t = await getTranslations('Admin'), s = await getTranslations('AdminShell'), l = await getTranslations('AdminShell.productList'), x = await getTranslations('ProductTrash'), b = await getTranslations('ProductBulk');
  const query = await searchParams, raw = (key: string) => typeof query[key] === 'string' ? query[key] as string : '';

  const [productResult, categoryResult] = await Promise.all([
    session.client.from('store_products').select('*,store_product_translations(*),store_product_categories(category_id),store_product_media(path,position)').order('created_at', {ascending: false}),
    session.client.from('store_categories').select('id,name').order('position')
  ]);
  if (productResult.error || categoryResult.error) return <><AdminPageHeader title={s('products')}/><p className="notice" role="alert">{t('loadError')}</p></>;

  const categories = categoryResult.data.map(category => {const names = category.name as Record<string, string>; return {id: category.id, name: names[locale] ?? names.tr ?? category.id};});
  const categoryName = new Map(categories.map(category => [category.id, category.name]));
  // "trash" is its own view: products in the trash are left out of every other count and filter.
  const inTrash = raw('status') === 'trash';
  const status = inTrash ? '' : statuses.find(value => value === raw('status')) ?? '';
  const done = outcomes.find(value => value === raw('done')), problem = problems.find(value => value === raw('error'));
  const sort = sorts.find(value => value === raw('sort')) ?? 'newest';
  const category = raw('category') === 'none' || categoryName.has(raw('category')) ? raw('category') : '';
  const issuesOnly = raw('issues') === '1';
  const search = raw('q').trim().slice(0, 80);

  const canEdit = session.can('catalog.edit');
  // Ticked products are changed together from the selection bar (in the trash: restored or deleted for good).
  const bulk = canEdit;
  const every = productResult.data.map(product => {
    const copy = (code: string) => product.store_product_translations.find(row => row.locale === code);
    const own = copy(locale) ?? copy('tr') ?? product.store_product_translations[0];
    const categoryIds = product.store_product_categories.map(row => row.category_id);
    const image = adminProductImage(product);
    const missing: Check[] = [];
    if (!image) missing.push('photo');
    if (!categoryIds.length) missing.push('category');
    if (!copy('tr')?.description.trim()) missing.push('description');
    if (!copy('en')?.name.trim()) missing.push('english');
    return {...product, name: own?.name || product.id, slugEn: copy('en')?.slug, image, categoryIds, missing, deletedAt: product.deleted_at ?? null};
  });
  type Row = (typeof every)[number];
  const trashed = every.filter(product => product.deletedAt), all = inTrash ? trashed : every.filter(product => !product.deletedAt);
  const confirming = inTrash ? trashed.find(product => product.id === raw('confirm')) : undefined;

  const needle = search.toLocaleLowerCase(locale);
  const matches = (product: Row, ignoreStatus = false) =>
    (ignoreStatus || !status || product.status === status)
    && (!category || (category === 'none' ? !product.categoryIds.length : product.categoryIds.includes(category)))
    && (!issuesOnly || product.missing.length > 0)
    && (!needle || [product.name, product.sku, product.id].some(value => value.toLocaleLowerCase(locale).includes(needle)));
  const order: Record<(typeof sorts)[number], (a: Row, b: Row) => number> = {
    newest: (a, b) => b.created_at.localeCompare(a.created_at),
    updated: (a, b) => b.updated_at.localeCompare(a.updated_at),
    name: (a, b) => a.name.localeCompare(b.name, locale),
    priceHigh: (a, b) => b.price_cents - a.price_cents,
    priceLow: (a, b) => a.price_cents - b.price_cents
  };
  const shown = all.filter(product => matches(product)).sort(order[sort]);
  const countFor = (value: string) => every.filter(product => !product.deletedAt).filter(product => matches(product, true) && (!value || product.status === value)).length;
  const withIssues = every.filter(product => !product.deletedAt && product.missing.length > 0).length;

  const href = (next: Partial<Record<'status' | 'sort' | 'category' | 'issues' | 'q' | 'confirm', string>>) => {
    const state = {status: inTrash ? 'trash' : status, sort: sort === 'newest' ? '' : sort, category, issues: issuesOnly ? '1' : '', q: search, ...next};
    const params = new URLSearchParams(Object.entries(state).filter(([, value]) => value));
    const text = params.toString();
    return text ? `/panel/urunler?${text}` : '/panel/urunler';
  };
  const filtered = Boolean(search || category || issuesOnly);
  const date = new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul'});
  const fullDate = new Intl.DateTimeFormat(locale, {dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Istanbul'});

  return <>
    <AdminPageHeader section={s('groupCatalog')} title={s('products')} intro={s('productsIntro')} actions={canEdit && <Link href="/panel/urun-ekle" className="button"><AdminIcon name="newProduct"/>{s('newProduct')}</Link>}/>

    <div className="pl-toolbar">
      <nav className="admin-segments" aria-label={s('filterLabel')}>
        {(['', ...statuses] as const).map(value => <Link key={value || 'all'} href={href({status: value})} aria-current={!inTrash && status === value ? 'page' : undefined}>
          {value ? t(value) : s('filterAll')}<span>{countFor(value)}</span>
        </Link>)}
        <Link href={href({status: 'trash', issues: ''})} aria-current={inTrash ? 'page' : undefined} className="pl-trash-tab"><AdminIcon name="trash"/>{x('tab')}<span>{trashed.length}</span></Link>
      </nav>
      {!inTrash && <Link href={href({issues: issuesOnly ? '' : '1'})} className="pl-issues" aria-pressed={issuesOnly}>
        <AdminIcon name="alert"/>{l('needsWork')}<span>{withIssues}</span>
      </Link>}
    </div>

    {done && <p className="admin-flash" role="status">{done === 'bulk' ? b(`done.${bulkOps.find(value => value === raw('op')) ?? 'status'}`, {count: Number(raw('count')) || 0}) : x(`done.${done}`)}</p>}
    {Number(raw('failed')) > 0 && <p className="notice" role="alert">{b('failed', {count: Number(raw('failed'))})}</p>}
    {problem && <p className="notice" role="alert">{x(`error.${problem}`)}</p>}
    {inTrash && <p className="pl-trash-intro admin-muted">{x('intro')}</p>}
    {confirming && <section className="admin-card pl-confirm" role="alertdialog" aria-labelledby="pl-confirm-title" aria-describedby="pl-confirm-text">
      <span className="pe-icon"><AdminIcon name="alert"/></span>
      <div>
        <h2 id="pl-confirm-title">{x('confirmTitle', {name: confirming.name})}</h2>
        <p id="pl-confirm-text">{x('confirmText')}</p>
        <div className="pl-confirm-actions">
          <form action={purgeProduct}><input type="hidden" name="id" value={confirming.id}/><button className="button pl-danger"><AdminIcon name="trash"/>{x('confirmYes')}</button></form>
          <Link href={href({confirm: ''})} className="button button-outline">{x('cancel')}</Link>
        </div>
      </div>
    </section>}

    <Form action="" className="pl-filters" role="search">
      {(status || inTrash) && <input type="hidden" name="status" value={inTrash ? 'trash' : status}/>}
      {issuesOnly && <input type="hidden" name="issues" value="1"/>}
      <label className="pl-search">
        <span className="sr-only">{s('searchLabel')}</span>
        <AdminIcon name="search"/>
        <input name="q" type="search" defaultValue={search} placeholder={s('searchPlaceholder')} maxLength={80}/>
      </label>
      <label className="pl-select">
        <span>{l('category')}</span>
        <AutoSubmitSelect name="category" defaultValue={category}>
          <option value="">{l('allCategories')}</option>
          {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          <option value="none">{l('uncategorized')}</option>
        </AutoSubmitSelect>
      </label>
      <label className="pl-select">
        <span>{l('sort')}</span>
        <AutoSubmitSelect name="sort" defaultValue={sort}>
          {sorts.map(value => <option key={value} value={value}>{l(`sorts.${value}`)}</option>)}
        </AutoSubmitSelect>
      </label>
      <button className="button button-outline">{s('search')}</button>
    </Form>

    <p className="pl-summary" role="status">
      <span>{l('showing', {count: shown.length, total: all.length})}</span>
      {filtered && <Link href={href({q: '', category: '', issues: ''})} className="text-link">{l('clearFilters')}</Link>}
    </p>

    {shown.length ? <div className="pl-table" role="table" aria-label={s('products')}>
      <div className="pl-head" role="row">
        <span role="columnheader" className="pl-col-product">{bulk && <BulkSelectAll form="pl-bulk" label={x('selectAll')}/>}{l('colProduct')}</span>
        <span role="columnheader" className="pl-col-categories">{l('colCategories')}</span>
        <span role="columnheader" className="pl-col-price">{l('colPrice')}</span>
        <span role="columnheader">{l('colStatus')}</span>
        <span role="columnheader" className="pl-col-ready">{l('colReadiness')}</span>
        <span role="columnheader" className="pl-col-updated">{inTrash ? x('colDeleted') : l('colUpdated')}</span>
        <span role="columnheader"><span className="sr-only">{l('colActions')}</span></span>
      </div>
      {shown.map(product => {
        const names = product.categoryIds.map(id => categoryName.get(id)).filter((name): name is string => Boolean(name));
        const compare = product.compare_at_price_cents && product.compare_at_price_cents > product.price_cents ? product.compare_at_price_cents : null;
        return <div key={product.id} role="row" className={`pl-row${canEdit ? ' pl-row-link' : ''}`}>
          <span role="cell" className="pl-product">
            {bulk && <input type="checkbox" name="ids" value={product.id} form="pl-bulk" className="pl-check" aria-label={x('selectRow', {name: product.name})}/>}
            <span className="admin-thumb">{product.image ? <Image src={product.image} alt="" fill sizes="52px"/> : <span aria-hidden="true">{product.name.charAt(0)}</span>}</span>
            <span className="pl-name">
              {canEdit ? <Link href={`/panel/urunler/${product.id}`}>{product.name}</Link> : <strong>{product.name}</strong>}
              <small>{product.sku}</small>
            </span>
          </span>
          <span role="cell" className="pl-categories">
            {names.length ? <>{names.slice(0, 2).map(name => <span key={name} className="pl-chip">{name}</span>)}{names.length > 2 && <span className="pl-chip pl-chip-more" title={names.slice(2).join(', ')}>+{names.length - 2}</span>}</>
              : <span className="pl-empty">{l('uncategorized')}</span>}
          </span>
          <span role="cell" className="pl-price">
            <strong className="admin-num">{money(product.price_cents, locale)}</strong>
            {compare && <s className="admin-num"><span className="sr-only">{l('wasPrice')} </span>{money(compare, locale)}</s>}
          </span>
          <span role="cell" className="pl-status">{inTrash ? <span className="admin-badge admin-badge-trash">{x('badge')}</span> : <span className={`admin-badge admin-badge-${product.status}`}>{t(product.status)}</span>}</span>
          <span role="cell" className="pl-ready">
            {product.missing.length ? <span className="pl-checks">
              {checks.map(([key, icon]) => product.missing.includes(key) && <span key={key} className="pl-miss" title={l(`missing.${key}`)}><AdminIcon name={icon}/><span className="sr-only">{l(`missing.${key}`)}</span></span>)}
            </span> : <span className="pl-ok"><AdminIcon name="check"/>{l('ready')}</span>}
          </span>
          <span role="cell" className="pl-updated">{(() => {const when = inTrash && product.deletedAt ? product.deletedAt : product.updated_at; return <time dateTime={when} title={fullDate.format(new Date(when))}>{date.format(new Date(when))}</time>;})()}</span>
          <span role="cell" className="pl-actions">
            {canEdit && (inTrash ? <>
              <form action={restoreProduct}><input type="hidden" name="id" value={product.id}/><button className="pl-store" title={x('restore')}><AdminIcon name="refresh"/><span className="sr-only">{x('restoreNamed', {name: product.name})}</span></button></form>
              <Link href={href({confirm: product.id})} className="pl-store pl-store-danger" title={x('purge')}><AdminIcon name="trash"/><span className="sr-only">{x('purgeNamed', {name: product.name})}</span></Link>
            </> : <form action={trashProduct}><input type="hidden" name="id" value={product.id}/><button className="pl-store pl-store-danger" title={x('trash')}><AdminIcon name="trash"/><span className="sr-only">{x('trashNamed', {name: product.name})}</span></button></form>)}
            {product.status === 'active' && <ShopLink href={productHref(product, locale)} target="_blank" className="pl-store" title={l('viewInStore')}><AdminIcon name="store"/><span className="sr-only">{l('viewInStoreNamed', {name: product.name})}</span></ShopLink>}
            {canEdit && !inTrash && <span className="admin-row-arrow" aria-hidden="true"><AdminIcon name="chevronRight"/></span>}
          </span>
        </div>;
      })}
    </div> : <div className="pl-none admin-card">
      <p>{inTrash && !filtered ? x('empty') : filtered || status ? s('noResults') : l('emptyCatalog')}</p>
      {filtered && <Link href={href({q: '', category: '', issues: ''})} className="button button-outline">{l('clearFilters')}</Link>}
    </div>}
    {bulk && shown.length > 0 && <ProductBulkBar id="pl-bulk" trash={inTrash} categories={categories}/>}
  </>;
}
