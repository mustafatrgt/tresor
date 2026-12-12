import {getTranslations, setRequestLocale} from 'next-intl/server';
import Form from 'next/form';
import {Link, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {formatNumber, formatPercent} from '@/lib/admin/format';
import {orderAddress} from '@/lib/commerce/order-display';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {AutoSubmitSelect} from '@/components/admin/auto-submit-select';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const sorts = ['spent', 'orders', 'recent', 'name'] as const;
const segments = ['returning', 'new', 'member', 'guest'] as const;
const day = 864e5, newWindow = 30 * day, loyalOrders = 3;
type Customer = {email: string; name: string; phone: string; place: string; member: boolean; orders: number; spent: number; first: string; last: string; test: boolean};

export default async function CustomersPage({params, searchParams}: PageProps<'/[locale]/panel/musteriler'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('customers.view')) return redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), t = await getTranslations('Admin'), l = await getTranslations('AdminShell.customerList');
  const query = await searchParams, raw = (key: string) => typeof query[key] === 'string' ? query[key] as string : '';
  const tests = raw('test') === '1';
  const sort = sorts.find(value => value === raw('sirala')) ?? 'spent';
  const segment = segments.find(value => value === raw('grup')) ?? '';
  const term = raw('q').trim().toLocaleLowerCase(locale).slice(0, 80);

  const {data, error} = await session.client.from('store_orders').select('email,total_cents,status,is_test,created_at,user_id,delivery_address').order('created_at', {ascending: false}).limit(5000);
  const header = <AdminPageHeader section={s('groupSales')} title={s('customers')} intro={s('customersIntro')}/>;
  if (error) return <>{header}<p className="notice" role="alert">{t('loadError')}</p></>;

  // One row per e-mail address; cancelled orders don't count towards spend. Orders arrive newest first,
  // so the first order seen for an address carries its latest name, phone and place.
  const build = (withTests: boolean) => {
    const byEmail = new Map<string, Customer>();
    for (const order of data) {
      if ((order.is_test && !withTests) || order.status === 'cancelled' || (!withTests && order.status === 'draft')) continue;
      const email = order.email.toLowerCase();
      let row = byEmail.get(email);
      if (!row) {
        const address = orderAddress(order.delivery_address);
        row = {email, name: address.name, phone: address.phone, place: [address.district, address.city].filter(Boolean).join(', '), member: false, orders: 0, spent: 0, first: order.created_at, last: order.created_at, test: true};
        byEmail.set(email, row);
      }
      row.orders += 1; row.spent += order.total_cents ?? 0; row.member ||= Boolean(order.user_id); row.test &&= order.is_test;
      if (order.created_at < row.first) row.first = order.created_at;
      if (order.created_at > row.last) row.last = order.created_at;
    }
    return [...byEmail.values()];
  };
  const all = build(tests);
  const hiddenTests = tests ? 0 : build(true).length - all.length;
  const now = new Date().getTime();
  const isNew = (c: Customer) => now - new Date(c.first).getTime() <= newWindow;
  const inSegment = (c: Customer, key: string) => key === 'returning' ? c.orders > 1 : key === 'new' ? isNew(c) : key === 'member' ? c.member : key === 'guest' ? !c.member : true;

  const returning = all.filter(c => c.orders > 1).length, spent = all.reduce((sum, c) => sum + c.spent, 0);
  const members = all.filter(c => c.member).length, fresh = all.filter(isNew).length;
  const order: Record<(typeof sorts)[number], (a: Customer, b: Customer) => number> = {
    spent: (a, b) => b.spent - a.spent,
    orders: (a, b) => b.orders - a.orders || b.spent - a.spent,
    recent: (a, b) => b.last.localeCompare(a.last),
    name: (a, b) => (a.name || a.email).localeCompare(b.name || b.email, locale)
  };
  const shown = all.filter(c => inSegment(c, segment) && (!term || c.email.includes(term) || c.name.toLocaleLowerCase(locale).includes(term) || c.phone.includes(term)))
    .sort(order[sort]).slice(0, 300);

  const href = (next: Record<string, string>) => {
    const state: Record<string, string> = {q: term, test: tests ? '1' : '', sirala: sort === 'spent' ? '' : sort, grup: segment, ...next};
    return {pathname: '/panel/musteriler' as const, query: Object.fromEntries(Object.entries(state).filter(([, value]) => value))};
  };
  const date = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeZone: 'Europe/Istanbul'});
  const relative = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'});
  const ago = (iso: string) => {
    const days = Math.round((new Date(iso).getTime() - now) / day);
    return Math.abs(days) < 60 ? relative.format(days, 'day') : Math.abs(days) < 730 ? relative.format(Math.round(days / 30), 'month') : relative.format(Math.round(days / 365), 'year');
  };
  const tone = (email: string) => [...email].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
  const filtered = Boolean(term || segment);

  return <>
    {header}
    <dl className="admin-tiles cl-tiles">
      <div><dt>{s('tile.customers')}</dt><dd><strong>{formatNumber(all.length, locale)}</strong><small>{l('newCount', {count: fresh})}</small></dd></div>
      <div><dt>{s('tile.returning')}</dt><dd><strong>{formatPercent(all.length ? returning / all.length : 0, locale)}</strong><small>{s('returningCount', {count: returning})}</small></dd></div>
      <div><dt>{s('tile.lifetime')}</dt><dd><strong>{money(all.length ? Math.round(spent / all.length) : 0, locale)}</strong><small>{l('totalSpent', {amount: money(spent, locale)})}</small></dd></div>
      <div><dt>{l('memberShare')}</dt><dd><strong>{formatPercent(all.length ? members / all.length : 0, locale)}</strong><small>{l('memberCount', {count: members})}</small></dd></div>
    </dl>

    <div className="pl-toolbar">
      <nav className="admin-segments" aria-label={l('segmentLabel')}>
        {(['', ...segments] as const).map(key => <Link key={key || 'all'} href={href({grup: key})} aria-current={segment === key ? 'page' : undefined}>
          {key ? l(`segments.${key}`) : s('filterAll')}<span>{all.filter(c => inSegment(c, key)).length}</span>
        </Link>)}
      </nav>
      <Link href={href({test: tests ? '' : '1'})} className="pl-issues cl-tests" aria-pressed={tests}>
        <AdminIcon name="eye"/>{l('includeTests')}
      </Link>
    </div>

    <Form action="" className="pl-filters" role="search">
      {tests && <input type="hidden" name="test" value="1"/>}
      {segment && <input type="hidden" name="grup" value={segment}/>}
      <label className="pl-search">
        <span className="sr-only">{s('customerSearch')}</span>
        <AdminIcon name="search"/>
        <input name="q" type="search" defaultValue={term} placeholder={l('searchPlaceholder')} maxLength={80}/>
      </label>
      <label className="pl-select">
        <span>{l('sort')}</span>
        <AutoSubmitSelect name="sirala" defaultValue={sort}>
          {sorts.map(key => <option key={key} value={key}>{l(`sorts.${key}`)}</option>)}
        </AutoSubmitSelect>
      </label>
      <button className="button button-outline">{s('search')}</button>
    </Form>

    <p className="pl-summary" role="status">
      <span>{l('showing', {count: shown.length, total: all.length})}{tests && <> · {s('customersWithTests')}</>}</span>
      {filtered && <Link href={href({q: '', grup: ''})} className="text-link">{l('clearFilters')}</Link>}
    </p>

    {shown.length ? <div className="pl-table cl-table" role="table" aria-label={s('customers')}>
      <div className="cl-head" role="row">
        <span role="columnheader">{s('colCustomer')}</span>
        <span role="columnheader" className="cl-col-place">{l('colPlace')}</span>
        <span role="columnheader" className="cl-col-num">{s('colOrders')}</span>
        <span role="columnheader" className="cl-col-num">{s('colSpent')}</span>
        <span role="columnheader" className="cl-col-num cl-col-avg">{s('colAverage')}</span>
        <span role="columnheader">{s('colLast')}</span>
        <span role="columnheader"><span className="sr-only">{l('colOpen')}</span></span>
      </div>
      {shown.map(c => <div key={c.email} role="row" className="cl-row">
        <span role="cell" className="cl-person">
          <span className={`cl-avatar cl-avatar-${tone(c.email)}`} aria-hidden="true">{(c.name || c.email).charAt(0).toLocaleUpperCase(locale)}</span>
          <span className="cl-who">
            <Link href={{pathname: '/panel/siparisler', query: {q: c.email}}}>{c.name || c.email}</Link>
            <small>{c.name ? c.email : ''}{c.name && c.phone ? ' · ' : ''}{c.phone}</small>
            <span className="cl-tags">
              <span className={`cl-tag${c.member ? ' cl-tag-member' : ''}`}>{s(c.member ? 'member' : 'guest')}</span>
              {c.orders >= loyalOrders && <span className="cl-tag cl-tag-loyal"><AdminIcon name="star"/>{l('loyal')}</span>}
              {isNew(c) && <span className="cl-tag cl-tag-new">{l('new')}</span>}
              {c.test && <span className="cl-tag cl-tag-test">{l('test')}</span>}
            </span>
          </span>
        </span>
        <span role="cell" className="cl-place">{c.place || <span className="pl-empty">—</span>}</span>
        <span role="cell" className="cl-num">{formatNumber(c.orders, locale)}</span>
        <span role="cell" className="cl-num cl-spent">{money(c.spent, locale)}</span>
        <span role="cell" className="cl-num cl-avg">{money(Math.round(c.spent / c.orders), locale)}</span>
        <span role="cell" className="cl-last"><time dateTime={c.last} title={date.format(new Date(c.last))}>{ago(c.last)}</time><small>{l('since', {date: date.format(new Date(c.first))})}</small></span>
        <span role="cell" className="admin-row-arrow" aria-hidden="true"><AdminIcon name="chevronRight"/></span>
      </div>)}
    </div> : <div className="pl-none admin-card">
      <span className="ol-empty-icon" aria-hidden="true"><AdminIcon name="customers"/></span>
      <p>{filtered ? s('noResults') : s('customersEmpty')}</p>
      {hiddenTests > 0 && !filtered && <Link href={href({test: '1'})} className="button button-outline">{l('showTests', {count: hiddenTests})}</Link>}
      {filtered && <Link href={href({q: '', grup: ''})} className="button button-outline">{l('clearFilters')}</Link>}
    </div>}
    <p className="admin-footnote">{l('rowHint')}</p>
  </>;
}
