import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {formatNumber, formatPercent} from '@/lib/admin/format';
import {AdminPageHeader} from '@/components/admin/page-header';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const sorts = ['spent', 'orders', 'recent'] as const;
type Customer = {email: string; name: string; member: boolean; orders: number; spent: number; first: string; last: string};

export default async function CustomersPage({params, searchParams}: PageProps<'/[locale]/panel/musteriler'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('customers.view')) redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), t = await getTranslations('Admin');
  const query = await searchParams;
  const tests = query.test === '1', sort = sorts.find(x => x === query.sirala) ?? 'spent';
  const term = typeof query.q === 'string' ? query.q.trim().toLocaleLowerCase(locale).slice(0, 80) : '';
  const {data, error} = await session!.client.from('store_orders').select('email,total_cents,status,is_test,created_at,user_id,delivery_address').order('created_at', {ascending: false}).limit(5000);
  const header = <AdminPageHeader title={s('customers')} intro={s('customersIntro')}/>;
  if (error) return <>{header}<p className="notice" role="alert">{t('loadError')}</p></>;

  // One row per e-mail address; cancelled orders don't count towards spend.
  const byEmail = new Map<string, Customer>();
  for (const order of data) {
    if ((order.is_test && !tests) || order.status === 'cancelled' || (!tests && order.status === 'draft')) continue;
    const email = order.email.toLowerCase(), address = order.delivery_address as {name?: unknown} | null;
    const row = byEmail.get(email) ?? {email, name: typeof address?.name === 'string' ? address.name : '', member: false, orders: 0, spent: 0, first: order.created_at, last: order.created_at};
    row.orders += 1; row.spent += order.total_cents ?? 0; row.member ||= Boolean(order.user_id);
    if (order.created_at < row.first) row.first = order.created_at;
    if (order.created_at > row.last) row.last = order.created_at;
    byEmail.set(email, row);
  }
  const all = [...byEmail.values()];
  const returning = all.filter(c => c.orders > 1).length, spent = all.reduce((sum, c) => sum + c.spent, 0);
  const shown = all.filter(c => !term || c.email.includes(term) || c.name.toLocaleLowerCase(locale).includes(term))
    .sort((a, b) => sort === 'orders' ? b.orders - a.orders || b.spent - a.spent : sort === 'recent' ? b.last.localeCompare(a.last) : b.spent - a.spent).slice(0, 300);
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {dateStyle: 'medium', timeZone: 'Europe/Istanbul'});
  const href = (next: Record<string, string>) => ({pathname: '/panel/musteriler', query: {...(term ? {q: term} : {}), ...(tests ? {test: '1'} : {}), ...(sort !== 'spent' ? {sirala: sort} : {}), ...next}});
  return <>
    {header}
    <dl className="admin-tiles admin-tiles-3">
      <div><dt>{s('tile.customers')}</dt><dd><strong>{formatNumber(all.length, locale)}</strong></dd></div>
      <div><dt>{s('tile.returning')}</dt><dd><strong>{formatPercent(all.length ? returning / all.length : 0, locale)}</strong><small>{s('returningCount', {count: returning})}</small></dd></div>
      <div><dt>{s('tile.lifetime')}</dt><dd><strong>{money(all.length ? Math.round(spent / all.length) : 0, locale)}</strong></dd></div>
    </dl>
    <div className="admin-toolbar">
      <nav className="admin-segments" aria-label={s('sortLabel')}>{sorts.map(key => <Link key={key} href={href({sirala: key})} aria-current={sort === key ? 'page' : undefined}>{s(`sort.${key}`)}</Link>)}</nav>
      <form className="admin-search" method="get" role="search">
        {tests && <input type="hidden" name="test" value="1"/>}{sort !== 'spent' && <input type="hidden" name="sirala" value={sort}/>}
        <label className="sr-only" htmlFor="customer-search">{s('customerSearch')}</label>
        <input id="customer-search" name="q" type="search" defaultValue={term} placeholder={s('customerSearch')}/>
        <button className="button button-outline">{s('search')}</button>
      </form>
    </div>
    <section className="admin-card admin-card-flush" aria-label={s('customers')}>
      {shown.length ? <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">{s('colCustomer')}</th><th scope="col">{s('colAccount')}</th><th scope="col" className="admin-num">{s('colOrders')}</th><th scope="col" className="admin-num">{s('colSpent')}</th><th scope="col" className="admin-num">{s('colAverage')}</th><th scope="col">{s('colFirst')}</th><th scope="col">{s('colLast')}</th></tr></thead>
        <tbody>{shown.map(c => <tr key={c.email}>
          <th scope="row"><span className="admin-person"><span className="admin-avatar-sm" aria-hidden="true">{(c.name || c.email)[0]?.toLocaleUpperCase(locale)}</span><span><strong>{c.name || c.email}</strong>{c.name && <small>{c.email}</small>}</span></span></th>
          <td><span className={`admin-badge ${c.member ? 'admin-badge-active' : ''}`}>{s(c.member ? 'member' : 'guest')}</span></td>
          <td className="admin-num">{formatNumber(c.orders, locale)}</td>
          <td className="admin-num">{money(c.spent, locale)}</td>
          <td className="admin-num">{money(Math.round(c.spent / c.orders), locale)}</td>
          <td className="admin-muted">{date.format(new Date(c.first))}</td>
          <td className="admin-muted">{date.format(new Date(c.last))}</td>
        </tr>)}</tbody>
      </table></div> : <p className="admin-empty admin-empty-pad">{term ? s('noResults') : s('customersEmpty')}</p>}
    </section>
    <p className="admin-footnote">{tests ? s('customersWithTests') : <Link href={href({test: '1'})} className="text-link">{s('customersShowTests')}</Link>}</p>
  </>;
}
