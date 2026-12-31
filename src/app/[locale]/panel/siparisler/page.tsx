import {PhotoSamples} from '@/components/admin/photo-samples';
import {LabelSamples} from '@/components/admin/box-batch';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Form from 'next/form';
import {Link, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {formatNumber} from '@/lib/admin/format';
import {RefreshOrders} from '@/components/admin/refresh-orders';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {orderStatuses, orderAddress} from '@/lib/commerce/order-display';
import {formatWindow, parseWindowKey} from '@/lib/commerce/delivery-windows';
import {paymentOverdue} from '@/lib/commerce/payment';
import {occasionSourceIds} from '@/lib/order-source';
import {categoryTitle} from '@/components/shop/category-hero';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const perPage = 20;
const kinds = ['live', 'test'] as const;
/** Open orders the team still has to act on, in the order work happens. */
const open = ['pending_payment', 'confirmed', 'preparing', 'out_for_delivery'] as const;

export default async function OrdersPage({params, searchParams}: {params: Promise<{locale: string}>; searchParams: Promise<Record<string, string | undefined>>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('orders.view')) return redirect({href: '/panel', locale});
  const t = await getTranslations('OrderAdmin'), l = await getTranslations('OrderAdmin.list'), a = await getTranslations('Admin'), p = await getTranslations('OrderPayment'), s = await getTranslations('AdminShell');
  const q = await searchParams;

  const status = orderStatuses.find(value => value === q.status) ?? '';
  const kind = kinds.find(value => value === q.kind) ?? '';
  // `any` is every order from a special-day page; an id is one page.
  const source = q.source === 'any' || occasionSourceIds.includes(q.source ?? '') ? q.source ?? '' : '';
  const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Istanbul'}).format(new Date());
  const day = q.day === 'today' ? today : '';
  // Older links used ?number=12; the search box now takes a number, a name or an e-mail.
  const search = (q.q ?? q.number ?? '').trim().slice(0, 80);
  const page = Math.min(100000, Math.max(1, Number.parseInt(q.page ?? '1', 10) || 1));

  // Until the order-source migration is applied the column is missing: the list then loads without the source filter.
  const listQuery = (withSource: boolean) => {
  let list = session.client.from('store_orders')
    .select('id,number,status,payment_status,total_cents,email,delivery_address,fulfillment_method,is_test,created_at,payment_method,payment_due_at,store_order_items(name_snapshot,quantity)', {count: 'exact'})
    .order('cart_position', {referencedTable:'store_order_items', ascending:true, nullsFirst:false}).order('id', {referencedTable:'store_order_items'})
    .order('created_at', {ascending: false}).order('id');
  if (status) list = list.eq('status', status);
  if (kind) list = list.eq('is_test', kind === 'test');
  if (withSource && source === 'any') list = list.not('source_occasion', 'is', null);
  else if (withSource && source) list = list.eq('source_occasion', source);
  if (day) list = list.eq('delivery_address->>date', day).neq('status', 'cancelled');
  if (/^#?\d{1,12}$/.test(search)) list = list.eq('number', Number(search.replace('#', '')));
  else if (search) {
    // PostgREST filter syntax: keep only characters that cannot break out of the pattern.
    const safe = search.replace(/[^\p{L}\p{N}@._+\- ]/gu, '').trim();
    if (safe) list = list.or(`email.ilike.*${safe}*,delivery_address->>name.ilike.*${safe}*`);
  }
  return list.range((page - 1) * perPage, page * perPage - 1);
  };

  // A light second read for the counters: every order's status, kind, payment state and delivery day.
  let summary = session.client.from('store_orders').select('status,is_test,payment_method,payment_status,payment_due_at,delivery_address').limit(5000);
  if (kind) summary = summary.eq('is_test', kind === 'test');
  const missingColumn = (code?: string) => code === '42703' || code === 'PGRST204';
  const loadList = async () => {
    const first = await listQuery(true);
    return source && missingColumn(first.error?.code) ? listQuery(false) : first;
  };
  const [{data: orders, error, count}, {data: counted}, sourceNames] = await Promise.all([loadList(), summary, Promise.all(occasionSourceIds.map(async id => [id, await categoryTitle(id)] as const))]);
  const sourceName = new Map(sourceNames);
  // Sources are read on their own, so the list keeps working before the migration (errors leave them empty).
  const sources = new Map<string, string>();
  if (orders?.length) {
    const {data} = await session.client.from('store_orders').select('id,source_occasion').in('id', orders.map(order => order.id));
    for (const row of data ?? []) if (row.source_occasion) sources.set(row.id, row.source_occasion);
  }
  const sourceOptions = [...sourceNames].sort((x, y) => x[1].localeCompare(y[1], locale));

  const all = counted ?? [];
  const countOf = (value: string) => all.filter(order => !value || order.status === value).length;
  const tiles = [
    {key: 'pending_payment', count: countOf('pending_payment'), note: all.filter(order => paymentOverdue(order)).length, href: {status: 'pending_payment'}},
    {key: 'confirmed', count: countOf('confirmed'), href: {status: 'confirmed'}},
    {key: 'preparing', count: countOf('preparing'), href: {status: 'preparing'}},
    {key: 'today', count: all.filter(order => order.status !== 'cancelled' && orderAddress(order.delivery_address).date === today).length, href: {day: 'today'}}
  ];

  const href = (next: Record<string, string>) => {
    const state: Record<string, string> = {status, kind, source, day: day ? 'today' : '', q: search, ...next};
    const params = new URLSearchParams(Object.entries(state).filter(([, value]) => value));
    const text = params.toString();
    return text ? `/panel/siparisler?${text}` : '/panel/siparisler';
  };
  const total = count ?? 0, from = total ? (page - 1) * perPage + 1 : 0, to = Math.min(total, page * perPage);
  const filtered = Boolean(status || kind || source || day || search);
  const placed = new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'});
  const deliveryDay = new Intl.DateTimeFormat(locale, {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});
  const dayLabel = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
    if (value === today) return l('today');
    const tomorrow = new Date(`${today}T00:00:00Z`); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    if (value === tomorrow.toISOString().slice(0, 10)) return l('tomorrow');
    return deliveryDay.format(new Date(`${value}T00:00:00Z`));
  };

  return <>
    <AdminPageHeader section={s('groupSales')} title={t('title')} intro={t('intro')} actions={<RefreshOrders/>}/>
    <LabelSamples/>
    <PhotoSamples/>

    <div className="ol-tiles">
      {tiles.map(tile => <Link key={tile.key} href={href({status: '', day: '', page: '', ...tile.href})} className={`ol-tile ol-tile-${tile.key}`} aria-current={(tile.key === 'today' ? day : status === tile.key) ? 'true' : undefined}>
        <span>{l(`tiles.${tile.key}`)}</span>
        <strong className="admin-num">{formatNumber(tile.count, locale)}</strong>
        {tile.note ? <small className="ol-tile-alert"><AdminIcon name="alert"/>{l('overdueCount', {count: tile.note})}</small> : <small>{l(`tiles.${tile.key}Hint`)}</small>}
      </Link>)}
    </div>

    <div className="pl-toolbar ol-toolbar">
      <nav className="admin-segments" aria-label={l('statusFilter')}>
        {(['', ...open, 'delivered', 'cancelled'] as const).map(value => <Link key={value || 'all'} href={href({status: value, day: '', page: ''})} aria-current={status === value && !day ? 'page' : undefined}>
          {value ? a(`orderStatus.${value}`) : s('filterAll')}<span>{countOf(value)}</span>
        </Link>)}
      </nav>
    </div>

    <Form action="" className="pl-filters" role="search">
      {status && <input type="hidden" name="status" value={status}/>}
      {day && <input type="hidden" name="day" value="today"/>}
      {kind && <input type="hidden" name="kind" value={kind}/>}
      <label className="pl-search">
        <span className="sr-only">{l('searchLabel')}</span>
        <AdminIcon name="search"/>
        <input name="q" type="search" defaultValue={search} placeholder={l('searchPlaceholder')} maxLength={80}/>
      </label>
      <label className="pl-select">
        <span>{l('sourceFilter')}</span>
        <select name="source" defaultValue={source}>
          <option value="">{l('sourceAll')}</option>
          <option value="any">{l('sourceAny')}</option>
          {sourceOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <nav className="admin-segments ol-kind" aria-label={t('kind')}>
        {(['', ...kinds] as const).map(value => <Link key={value || 'all'} href={href({kind: value, page: ''})} aria-current={kind === value ? 'page' : undefined}>{value ? t(value) : t('allKinds')}</Link>)}
      </nav>
      <button className="button button-outline">{s('search')}</button>
    </Form>

    {error ? <p className="notice" role="alert">{t('loadError')}</p> : <>
      <p className="pl-summary" role="status">
        <span>{total ? l('range', {from, to, total}) : t('results', {count: 0})}{day && <> · {l('todayOnly')}</>}</span>
        {filtered && <Link href="/panel/siparisler" className="text-link">{t('reset')}</Link>}
      </p>

      {orders?.length ? <div className="pl-table ol-table" role="table" aria-label={t('title')}>
        <div className="ol-head" role="row">
          <span role="columnheader">{l('colOrder')}</span>
          <span role="columnheader">{l('colCustomer')}</span>
          <span role="columnheader" className="ol-col-items">{l('colItems')}</span>
          <span role="columnheader">{l('colDelivery')}</span>
          <span role="columnheader" className="ol-col-payment">{l('colPayment')}</span>
          <span role="columnheader">{l('colStatus')}</span>
          <span role="columnheader" className="ol-col-total">{l('colTotal')}</span>
          <span role="columnheader"><span className="sr-only">{l('colOpen')}</span></span>
        </div>
        {orders.map(order => {
          const address = orderAddress(order.delivery_address), name = address.name || order.email;
          const items = order.store_order_items ?? [], pieces = items.reduce((sum, item) => sum + item.quantity, 0);
          const window = address.window && parseWindowKey(address.window);
          const overdue = paymentOverdue(order);
          return <div key={order.id} role="row" className="ol-row">
            <span role="cell" className="ol-ref">
              <Link href={`/panel/siparisler/${order.id}`}>{order.is_test ? <><span className="ol-test" title={t('testNote')}>{l('testTag')}</span>{order.number}</> : `#${order.number}`}</Link>
              <small><time dateTime={order.created_at}>{placed.format(new Date(order.created_at))}</time></small>
              {sources.has(order.id) && <small className="ol-source"><AdminIcon name="calendar"/>{l('sourceTag', {name: sourceName.get(sources.get(order.id)!) ?? sources.get(order.id) ?? ''})}</small>}
            </span>
            <span role="cell" className="ol-customer">
              <span className="admin-avatar-sm" aria-hidden="true">{name.charAt(0).toLocaleUpperCase(locale)}</span>
              <span><strong>{name}</strong>{address.name && <small>{order.email}</small>}</span>
            </span>
            <span role="cell" className="ol-items">
              {items.length ? <><span>{items[0].quantity > 1 && <b>{items[0].quantity}× </b>}{items[0].name_snapshot}</span>{items.length > 1 && <small>{l('moreItems', {count: items.length - 1})}</small>}</> : <span className="pl-empty">—</span>}
              <span className="sr-only">{l('pieces', {count: pieces})}</span>
            </span>
            <span role="cell" className="ol-delivery">
              {order.fulfillment_method === 'pickup' ? <><strong><AdminIcon name="store"/>{l('pickup')}</strong><small>{dayLabel(address.date)}</small></>
                : <><strong className={address.date === today ? 'ol-today' : undefined}>{dayLabel(address.date) || l('noDate')}{window && <span> · {formatWindow(window)}</span>}</strong><small>{[address.neighborhood, address.district].filter(Boolean).join(', ')}</small></>}
            </span>
            <span role="cell" className="ol-payment">
              <span className={`ol-pay ol-pay-${order.payment_status}`}>{t(`payment.${order.payment_status}`)}</span>
              {overdue ? <small className="ol-overdue">{p('overdueFlag')}</small> : order.payment_method === 'transfer' || order.payment_method === 'cod' ? <small>{p(`method.${order.payment_method}`)}</small> : null}
            </span>
            <span role="cell" className="ol-status"><span className={`order-state order-state-${order.status}`}>{a(`orderStatus.${order.status}`)}</span></span>
            <span role="cell" className="ol-total admin-num">{money(order.total_cents ?? 0, locale)}</span>
            <span role="cell" className="admin-row-arrow" aria-hidden="true"><AdminIcon name="chevronRight"/></span>
          </div>;
        })}
      </div> : <div className="pl-none admin-card">
        <span className="ol-empty-icon" aria-hidden="true"><AdminIcon name="orders"/></span>
        <p>{filtered ? t('empty') : l('emptyAll')}</p>
        {filtered && <Link href="/panel/siparisler" className="button button-outline">{t('reset')}</Link>}
      </div>}

      {total > perPage && <nav className="ol-pages" aria-label={t('pagination')}>
        {page > 1 ? <Link className="button button-outline" href={href({page: String(page - 1)})}><AdminIcon name="chevronLeft"/>{t('previous')}</Link> : <span/>}
        <span>{t('page', {page})}</span>
        {page * perPage < total ? <Link className="button button-outline" href={href({page: String(page + 1)})}>{t('next')}<AdminIcon name="chevronRight"/></Link> : <span/>}
      </nav>}
    </>}
  </>;
}
