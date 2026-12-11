import Image from 'next/image';
import {Link} from '@/i18n/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {configured, staffSession, createStoreClient} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {orderDate} from '@/lib/commerce/order-display';
import {adminProductImage} from '@/lib/admin/product-image';
import {change, loadAnalytics, readPeriod} from '@/lib/admin/analytics';
import {formatNumber, formatPercent, longDay, shortDay, statImage} from '@/lib/admin/format';
import {isSystemRole} from '@/lib/admin/permissions';
import {AnimatedNumber, Funnel, Sparkline, TrendChart} from '@/components/admin/charts';
import {PeriodControls} from '@/components/admin/period-controls';
import {Delta, Thumb} from '@/components/admin/stat';
import {AdminSubmit} from '@/components/admin/submit';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {signIn, signOut} from './actions';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

const openStatuses = ['pending_payment', 'confirmed', 'preparing', 'out_for_delivery'] as const;
/** "Ends soon" for coupons: within a week of the request. */
const weekAhead = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

export default async function AdminPage({params, searchParams}: PageProps<'/[locale]/panel'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const t = await getTranslations('Admin'), s = await getTranslations('AdminShell');
  const session = await staffSession();

  if (!session) {
    const recovery = await getTranslations('PasswordRecovery');
    const client = await createStoreClient(), user = client ? (await client.auth.getUser()).data.user : null;
    return <div className="admin-login">
      <div className="admin-login-brand">
        <Image src="/images/logo.webp" alt="Trésor — L’art d’offrir" width={852} height={371} sizes="220px" loading="eager"/>
        <span>{s('loginTag')}</span>
      </div>
      <div className="admin-login-card">
        <h1>{s('loginTitle')}</h1>
        <p>{s('loginIntro')}</p>
        {!configured() ? <p className="notice">{t('unconfigured')}</p>
          : user ? <><p className="notice" role="alert">{t('denied')}</p><form action={signOut}><button className="text-link">{t('logout')}</button></form></>
          : <form action={signIn} className="admin-form">
            {query.passwordReset && <p className="notice" role="status">{recovery('saved')}</p>}
            {query.error && <p className="notice" role="alert">{t('loginError')}</p>}
            <label className="field">{t('email')}<input name="email" type="email" autoComplete="username" required/></label>
            <label className="field">{t('password')}<input name="password" type="password" autoComplete="current-password" minLength={8} required/></label>
            <AdminSubmit label={t('login')} pendingLabel={t('pending')}/>
            <Link className="text-link" href="/sifremi-unuttum">{recovery('forgot')}</Link>
          </form>}
      </div>
    </div>;
  }

  const {days, tests} = readPeriod(query);
  const seesSales = session.can('analytics.view'), seesOrders = session.can('orders.view');
  const [analytics, productResult, recentResult, openResult, couponResult] = await Promise.all([
    seesSales ? loadAnalytics(session.client, days, tests, locale) : Promise.resolve(null),
    session.client.from('store_products').select('id,status,kind,price_cents,sku,presentation,store_product_translations(locale,name),store_product_media(path,position)').order('created_at', {ascending: false}),
    session.client.from('store_orders').select('id,number,status,total_cents,created_at,is_test,fulfillment_method,email').order('created_at', {ascending: false}).limit(7),
    session.client.from('store_orders').select('status,is_test').in('status', [...openStatuses]).limit(1000),
    session.client.from('store_coupons').select('code,active,ends_at').eq('active', true).not('ends_at', 'is', null).lte('ends_at', weekAhead())
  ]);
  if (productResult.error || recentResult.error || openResult.error) return <><AdminPageHeader title={s('overview')}/><p className="notice" role="alert">{t('loadError')}</p></>;

  const canEdit = session.can('catalog.edit');
  const nameOf = (row: {store_product_translations: {locale: string; name: string}[]; sku: string}) => row.store_product_translations.find(x => x.locale === locale)?.name ?? row.store_product_translations.find(x => x.locale === 'tr')?.name ?? row.sku;
  const drafts = productResult.data.filter(p => p.status === 'draft');
  const withoutPhoto = productResult.data.filter(p => p.status === 'active' && !adminProductImage(p));
  const open = openResult.data.filter(o => tests || !o.is_test);
  const openCount = (status: typeof openStatuses[number]) => open.filter(o => o.status === status).length;
  const ending = couponResult.error ? [] : couponResult.data;
  const todo = [
    {key: 'pending_payment', icon: 'clock', count: openCount('pending_payment'), href: '/panel/siparisler?status=pending_payment'},
    {key: 'confirmed', icon: 'orders', count: openCount('confirmed'), href: '/panel/siparisler?status=confirmed'},
    {key: 'preparing', icon: 'products', count: openCount('preparing'), href: '/panel/siparisler?status=preparing'},
    {key: 'out_for_delivery', icon: 'delivery', count: openCount('out_for_delivery'), href: '/panel/siparisler?status=out_for_delivery'},
    {key: 'drafts', icon: 'edit', count: drafts.length, href: '/panel/urunler?status=draft'},
    {key: 'photos', icon: 'photo', count: withoutPhoto.length, href: '/panel/urunler?status=active'},
    {key: 'coupons', icon: 'coupons', count: ending.length, href: '/panel/kuponlar'}
  ] as const;
  const pendingTodo = todo.filter(item => item.count > 0);

  const cur = analytics?.current, prev = analytics?.previous;
  const series = analytics?.series ?? [], before = analytics?.previous_series ?? [];
  const aov = (x?: {revenue: number; orders: number}) => x && x.orders ? Math.round(x.revenue / x.orders) : 0;
  const rate = (x?: {orders: number; visitors: number}) => x && x.visitors ? x.orders / x.visitors : 0;
  const stats = cur && prev ? [
    {key: 'orders', value: cur.orders, format: 'number', delta: change(cur.orders, prev.orders), spark: series.map(d => d.orders)},
    {key: 'aov', value: aov(cur), format: 'money', delta: change(aov(cur), aov(prev)), spark: series.map(d => d.orders ? d.revenue / d.orders : 0)},
    {key: 'visitors', value: cur.visitors, format: 'number', delta: change(cur.visitors, prev.visitors), spark: series.map(d => d.visitors)},
    {key: 'conversion', value: rate(cur), format: 'percent', delta: change(rate(cur), rate(prev)), spark: series.map(d => d.visitors ? d.orders / d.visitors : 0)}
  ] as const : [];
  // Today against the period's daily average: how busy the shop is right now.
  const today = series.at(-1), earlier = series.slice(0, -1);
  const usual = earlier.length ? earlier.reduce((sum, d) => sum + d.visitors, 0) / earlier.length : 0;
  const pace = today && usual > 0 ? today.visitors / usual : null;
  const ranked = (analytics?.products ?? []).filter(p => p.views > 0).slice(0, 5), topViews = ranked[0]?.views ?? 1;
  const roleName = isSystemRole(session.role) ? s(`roles.${session.role}`) : session.roleName ?? session.role;
  const range = analytics ? s('rangeLabel', {from: longDay(analytics.from, locale), to: longDay(analytics.to, locale)}) : s('overviewIntro');

  return <>
    <AdminPageHeader title={s('overview')} intro={seesSales ? range : s('overviewIntro')} actions={seesSales && <PeriodControls base="/panel" days={days} tests={tests}/>}/>
    {query.created && <p className="admin-flash" role="status">{t('created')}</p>}

    <div className="admin-bento">
    <section className={`admin-hero admin-hero-dark ${analytics ? 'admin-bento-8' : 'admin-bento-12'}`} aria-labelledby="sales-title">
      {analytics && cur && prev ? <>
        <div className="admin-hero-head">
          <div>
            <h2 id="sales-title">{s('salesTitle', {days})}</h2>
            <p className="admin-hero-figure"><AnimatedNumber value={cur.revenue} format="money"/></p>
            <p className="admin-hero-sub"><Delta value={change(cur.revenue, prev.revenue)}/> {s('vsPrevious', {days})}{cur.discounts > 0 && <> · {s('discountsGiven', {amount: money(cur.discounts, locale)})}</>}</p>
          </div>
          {tests && <p className="admin-hero-note">{s('testsIncluded')}</p>}
          {!tests && cur.revenue === 0 && prev.revenue === 0 && <p className="admin-hero-note">{s('noSalesYet')}</p>}
        </div>
        <TrendChart tone="dark" title={s('salesChart', {days})} format="money" currentLabel={s('thisPeriod')} previousLabel={s('previousPeriod')}
          points={series.map((d, i) => ({label: shortDay(d.day, locale), full: longDay(d.day, locale), value: d.revenue, previous: before[i]?.revenue ?? 0}))}/>
        <dl className="admin-stats">{stats.map((stat, i) => <div key={stat.key}>
          <dt>{s(`stat.${stat.key}`)}</dt>
          <dd><strong><AnimatedNumber value={stat.value} format={stat.format} delay={250 + i * 90}/></strong><Delta value={stat.delta}/></dd>
          <dd className="admin-stats-spark"><Sparkline values={stat.spark}/></dd>
        </div>)}</dl>
      </> : <div className="admin-setup">
        <h2 id="sales-title">{s(seesSales ? 'setupTitle' : 'welcomeTitle')}</h2>
        <p>{seesSales ? s('setupText') : s('welcomeText', {role: roleName})}</p>
      </div>}
    </section>

    {analytics && today && <section className="admin-card admin-today admin-bento-4" aria-labelledby="today-title">
      <header className="admin-card-head"><h2 id="today-title">{s('todayTitle')}</h2><span className="admin-live" aria-hidden="true"/></header>
      <div className="admin-ring" role="img" aria-label={pace === null ? s('todayPaceEmpty') : s('todayPace', {percent: formatPercent(pace, locale)})}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs><linearGradient id="today-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="admin-ring-from"/><stop offset="1" className="admin-ring-to"/></linearGradient></defs>
          <circle cx="60" cy="60" r="52"/>
          {pace !== null && pace > 0 && <circle cx="60" cy="60" r="52" pathLength={100} stroke="url(#today-ring)" style={{'--p': Math.max(2, Math.round(Math.min(1, pace) * 100))} as React.CSSProperties}/>}
        </svg>
        <p><strong><AnimatedNumber value={today.visitors} format="number" delay={300}/></strong><span>{s('todayVisitors')}</span></p>
      </div>
      <p className="admin-today-pace">{pace === null ? s('todayPaceEmpty') : s('todayPace', {percent: formatPercent(pace, locale)})}</p>
      <dl className="admin-today-rows">
        <div><dt>{s('todayRevenue')}</dt><dd><AnimatedNumber value={today.revenue} format="money" delay={380}/></dd></div>
        <div><dt>{s('todayOrders')}</dt><dd><AnimatedNumber value={today.orders} format="number" delay={460}/></dd></div>
      </dl>
      {seesOrders && <Link href="/panel/siparisler" className="admin-today-link"><span>{s('todayOpen', {count: open.filter(o => o.status !== 'pending_payment').length})}</span><AdminIcon name="arrow"/></Link>}
    </section>}

      <section className={`admin-card ${analytics ? 'admin-bento-4' : 'admin-bento-6'}`} aria-labelledby="todo-title">
        <header className="admin-card-head"><h2 id="todo-title">{s('todoTitle')}</h2></header>
        {pendingTodo.length ? <ul className="admin-todo">{pendingTodo.map(item => <li key={item.key}>
          <Link href={item.href}><span className="admin-todo-icon"><AdminIcon name={item.icon}/></span><span>{s(`todo.${item.key}`, {count: item.count})}</span><AdminIcon name="arrow"/></Link>
        </li>)}</ul> : <p className="admin-empty admin-empty-good"><AdminIcon name="check"/>{s('todoClear')}</p>}
      </section>

      {analytics && <section className="admin-card admin-bento-4" aria-labelledby="interest-title">
        <header className="admin-card-head"><h2 id="interest-title">{s('interestTitle')}</h2><Link href="/panel/analitik" className="text-link">{s('details')}</Link></header>
        {ranked.length ? <ol className="admin-rank">{ranked.map((p, i) => <li key={p.id} style={{'--i': i, '--w': p.views / topViews} as React.CSSProperties}>
          <span className="admin-rank-no" aria-label={s('rank', {rank: i + 1})}>{i + 1}</span>
          <Thumb src={statImage(p)} size={48}/>
          <div><strong>{p.name}</strong><small>{s('interestNote', {carts: p.carts, units: p.units})}</small></div>
          <b>{formatNumber(p.views, locale)}</b>
          <i aria-hidden="true"/>
        </li>)}</ol> : <p className="admin-empty">{s('interestEmpty')}</p>}
      </section>}

      {analytics && <section className="admin-card admin-bento-4" aria-labelledby="funnel-title">
        <header className="admin-card-head"><h2 id="funnel-title">{s('funnelTitle')}</h2></header>
        <Funnel empty={s('funnelEmpty')} steps={cur ? [
          {key: 'visitors', label: s('funnel.visitors'), value: cur.visitors},
          {key: 'product', label: s('funnel.product'), value: cur.product_viewers},
          {key: 'cart', label: s('funnel.cart'), value: cur.cart_visitors},
          {key: 'checkout', label: s('funnel.checkout'), value: cur.checkout_visitors},
          {key: 'orders', label: s('funnel.orders'), value: cur.orders}
        ] : []}/>
      </section>}

      {seesOrders && <section className="admin-card admin-bento-8" aria-labelledby="recent-title">
        <header className="admin-card-head"><h2 id="recent-title">{s('recentOrders')}</h2><Link href="/panel/siparisler" className="text-link">{s('viewAll')}</Link></header>
        {recentResult.data.length ? <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th scope="col">{s('colOrder')}</th><th scope="col">{s('colCustomer')}</th><th scope="col">{s('colStatus')}</th><th scope="col">{s('colDate')}</th><th scope="col" className="admin-num">{s('colTotal')}</th></tr></thead>
          <tbody>{recentResult.data.map(order => <tr key={order.id}>
            <th scope="row"><Link className="admin-strong-link" href={`/panel/siparisler/${order.id}`}>{order.is_test ? 'TEST-' : '#'}{order.number}</Link></th>
            <td className="admin-truncate">{order.email}</td>
            <td><span className={`order-state order-state-${order.status}`}>{t(`orderStatus.${order.status}`)}</span></td>
            <td className="admin-muted">{orderDate(order.created_at, locale)}</td>
            <td className="admin-num">{money(order.total_cents ?? 0, locale)}</td>
          </tr>)}</tbody>
        </table></div> : <p className="admin-empty">{t('noOrders')}</p>}
      </section>}

      <section className={`admin-card ${seesOrders ? 'admin-bento-4' : analytics ? 'admin-bento-12' : 'admin-bento-6'}`} aria-labelledby="drafts-title">
        <header className="admin-card-head"><h2 id="drafts-title">{s('draftsTitle')}</h2>{canEdit && <Link href="/panel/urun-ekle" className="text-link">{s('newProduct')}</Link>}</header>
        {drafts.length ? <ul className="admin-mini-list">{drafts.slice(0, 6).map(p => <li key={p.id}>
          <Thumb src={adminProductImage(p)} size={40}/>
          <div><strong>{nameOf(p)}</strong><small>{money(p.price_cents, locale)}</small></div>
          <Link className="text-link" href={`/panel/urunler?status=draft&q=${encodeURIComponent(p.sku)}`}>{s('edit')}</Link>
        </li>)}</ul> : <p className="admin-empty">{s('draftsEmpty')}</p>}
        <p className="admin-footnote">{s('liveCount', {live: productResult.data.filter(p => p.status === 'active').length, total: productResult.data.length})}</p>
      </section>
    </div>
  </>;
}
