import Image from 'next/image';
import {Link} from '@/i18n/panel-navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {configured, staffSession, createStoreClient} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {orderAddress} from '@/lib/commerce/order-display';
import {formatWindow, parseWindowKey, readWindows, windowKey} from '@/lib/commerce/delivery-windows';
import {paymentOverdue} from '@/lib/commerce/payment';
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
  const t = await getTranslations('Admin'), s = await getTranslations('AdminShell'), l = await getTranslations('OrderAdmin.list');
  const session = await staffSession();

  if (!session) {
    const recovery = await getTranslations('PasswordRecovery');
    const client = await createStoreClient(), user = client ? (await client.auth.getUser()).data.user : null;
    return <div className="admin-login">
      <div className="admin-login-brand">
        <Image src="/images/logo-full.svg" alt="Trésor — L’art d’offrir" width={700} height={325} loading="eager"/>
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
  // Delivery days are Istanbul calendar dates, the same strings the checkout stores.
  const todayKey = new Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Istanbul'}).format(new Date());
  const next = new Date(`${todayKey}T00:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
  const tomorrowKey = next.toISOString().slice(0, 10);
  const planDay = query.plan === 'yarin' ? tomorrowKey : todayKey;
  const [analytics, productResult, recentResult, openResult, couponResult, planResult, settingsResult, reviewResult] = await Promise.all([
    seesSales ? loadAnalytics(session.client, days, tests, locale) : Promise.resolve(null),
    session.client.from('store_products').select('id,status,kind,price_cents,sku,presentation,store_product_translations(locale,name),store_product_media(path,position)').is('deleted_at', null).order('created_at', {ascending: false}),
    session.client.from('store_orders').select('id,number,status,total_cents,created_at,is_test,fulfillment_method,email,delivery_address,store_order_items(name_snapshot,quantity)')
      .order('cart_position', {referencedTable:'store_order_items', ascending:true, nullsFirst:false}).order('id', {referencedTable:'store_order_items'}).order('created_at', {ascending: false}).limit(6),
    session.client.from('store_orders').select('status,is_test,payment_method,payment_status,payment_due_at').in('status', [...openStatuses]).limit(1000),
    session.client.from('store_coupons').select('code,active,ends_at').eq('active', true).not('ends_at', 'is', null).lte('ends_at', weekAhead()),
    seesOrders ? session.client.from('store_orders').select('id,number,status,is_test,fulfillment_method,email,delivery_address,store_order_items(name_snapshot,quantity)')
      .order('cart_position', {referencedTable:'store_order_items', ascending:true, nullsFirst:false}).order('id', {referencedTable:'store_order_items'})
      .in('delivery_address->>date', [todayKey, tomorrowKey]).not('status', 'in', '(cancelled,draft)').order('number').limit(300) : Promise.resolve(null),
    // select('*') keeps the page working before the delivery hours migration is applied.
    seesOrders ? session.client.from('store_settings').select('*').maybeSingle() : Promise.resolve(null),
    // Reviews waiting for approval; none before the review moderation migration is applied.
    session.can('catalog.edit') ? session.client.rpc('store_admin_reviews', {p_status: 'pending'}) : Promise.resolve(null)
  ]);
  if (productResult.error || recentResult.error || openResult.error) return <><AdminPageHeader title={s('overview')}/><p className="notice" role="alert">{t('loadError')}</p></>;

  const canEdit = session.can('catalog.edit');
  const nameOf = (row: {store_product_translations: {locale: string; name: string}[]; sku: string}) => row.store_product_translations.find(x => x.locale === locale)?.name ?? row.store_product_translations.find(x => x.locale === 'tr')?.name ?? row.sku;
  const drafts = productResult.data.filter(p => p.status === 'draft');
  const withoutPhoto = productResult.data.filter(p => p.status === 'active' && !adminProductImage(p));
  const open = openResult.data.filter(o => tests || !o.is_test);
  const openCount = (status: typeof openStatuses[number]) => open.filter(o => o.status === status).length;
  const ending = couponResult.error ? [] : couponResult.data;
  const overdue = open.filter(o => paymentOverdue(o)).length;
  const pendingReviews = reviewResult && !reviewResult.error ? (reviewResult.data as {counts?: {pending?: number}} | null)?.counts?.pending ?? 0 : 0;
  const todo = [
    {key: 'overdue', icon: 'alert', count: overdue, href: '/panel/siparisler?status=pending_payment'},
    {key: 'pending_payment', icon: 'clock', count: openCount('pending_payment') - overdue, href: '/panel/siparisler?status=pending_payment'},
    {key: 'confirmed', icon: 'orders', count: openCount('confirmed'), href: '/panel/siparisler?status=confirmed'},
    {key: 'preparing', icon: 'products', count: openCount('preparing'), href: '/panel/siparisler?status=preparing'},
    {key: 'out_for_delivery', icon: 'delivery', count: openCount('out_for_delivery'), href: '/panel/siparisler?status=out_for_delivery'},
    {key: 'drafts', icon: 'edit', count: drafts.length, href: '/panel/urunler?status=draft'},
    {key: 'photos', icon: 'photo', count: withoutPhoto.length, href: '/panel/urunler?status=active'},
    {key: 'coupons', icon: 'coupons', count: ending.length, href: '/panel/kuponlar'},
    {key: 'reviews', icon: 'reviews', count: pendingReviews, href: '/panel/yorumlar'}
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
  // A comparison only means something once the shop has steady traffic: at least a week with visits
  // and a few visitors a day on average. Before that a handful of visits reads as thousands of percent.
  const activeDays = earlier.filter(d => d.visitors > 0).length;
  const pace = today && activeDays >= 7 && usual >= 3 ? today.visitors / usual : null;
  const paceText = pace === null ? s('todayPaceEmpty') : pace >= 2 ? s('todayPaceTimes', {times: formatNumber(Math.round(pace * 10) / 10, locale)}) : s('todayPace', {percent: formatPercent(pace, locale)});
  const ranked = (analytics?.products ?? []).filter(p => p.views > 0).slice(0, 5), topViews = ranked[0]?.views ?? 1;
  const roleName = isSystemRole(session.role) ? s(`roles.${session.role}`) : session.roleName ?? session.role;
  // Delivery plan: the shop's windows for the chosen day, with the orders booked into each.
  const planned = (planResult?.data ?? []).filter(o => tests || !o.is_test).map(o => ({...o, address: orderAddress(o.delivery_address)}));
  const plannedOn = (day: string) => planned.filter(o => o.address.date === day);
  const dayOrders = plannedOn(planDay);
  const settings = settingsResult?.data;
  const windows = readWindows(settings && 'delivery_windows' in settings ? settings.delivery_windows : undefined);
  const nowTime = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).format(new Date());
  const keys = [...windows.map(windowKey)];
  for (const o of dayOrders) if (o.fulfillment_method !== 'pickup' && o.address.window && !keys.includes(o.address.window)) keys.push(o.address.window);
  const slots = keys.map(key => ({key, window: parseWindowKey(key), orders: dayOrders.filter(o => o.fulfillment_method !== 'pickup' && o.address.window === key)}))
    .filter(slot => slot.window).sort((a, b) => a.window!.start.localeCompare(b.window!.start));
  const upcoming = planDay === todayKey ? slots.find(slot => slot.window!.start > nowTime)?.key : undefined;
  const slotState = (slot: typeof slots[number]) => planDay !== todayKey ? '' : nowTime >= slot.window!.end ? 'past' : nowTime >= slot.window!.start ? 'now' : slot.key === upcoming ? 'next' : '';
  const loose = [
    {key: 'pickup', orders: dayOrders.filter(o => o.fulfillment_method === 'pickup')},
    {key: 'noWindow', orders: dayOrders.filter(o => o.fulfillment_method !== 'pickup' && !parseWindowKey(o.address.window))}
  ].filter(group => group.orders.length);
  const planHref = (plan: string) => {
    const rest = Object.fromEntries(Object.entries(query).filter(([key, value]) => key !== 'plan' && key !== 'created' && typeof value === 'string')) as Record<string, string>;
    return {pathname: '/panel', query: plan ? {...rest, plan} : rest};
  };
  const itemLine = (items: {name_snapshot: string; quantity: number}[]) => items.length ? `${items[0].quantity > 1 ? `${items[0].quantity}× ` : ''}${items[0].name_snapshot}` : '';
  const placed = new Intl.DateTimeFormat(locale, {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'});
  const deliveryDay = new Intl.DateTimeFormat(locale, {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'});
  const dayLabel = (value: string) => !/^\d{4}-\d{2}-\d{2}$/.test(value) ? '' : value === todayKey ? l('today') : value === tomorrowKey ? l('tomorrow') : deliveryDay.format(new Date(`${value}T00:00:00Z`));
  const planRow = (o: typeof dayOrders[number]) => <li key={o.id}>
    <Link href={`/panel/siparisler/${o.id}`}>
      <span className="ov-plan-no">{o.is_test ? <span className="ol-test">{l('testTag')}</span> : '#'}{o.number}</span>
      <span className="ov-plan-who"><strong>{o.address.name || o.email}</strong><small>{[o.fulfillment_method === 'pickup' ? '' : [o.address.neighborhood, o.address.district].filter(Boolean).join(', '), itemLine(o.store_order_items ?? [])].filter(Boolean).join(' · ')}</small></span>
      <span className={`order-state order-state-${o.status}`}>{t(`orderStatus.${o.status}`)}</span>
    </Link>
  </li>;

  const draftsCard = (span: string) => <section className={`admin-card ${span}`} aria-labelledby="drafts-title">
    <header className="admin-card-head"><h2 id="drafts-title">{s('draftsTitle')}</h2>{canEdit && <Link href="/panel/urun-ekle" className="text-link">{s('newProduct')}</Link>}</header>
    {drafts.length ? <ul className="admin-mini-list">{drafts.slice(0, 6).map(p => <li key={p.id}>
      <Thumb src={adminProductImage(p)} size={40}/>
      <div><strong>{nameOf(p)}</strong><small>{money(p.price_cents, locale)}</small></div>
      <Link className="text-link" href={`/panel/urunler?status=draft&q=${encodeURIComponent(p.sku)}`}>{s('edit')}</Link>
    </li>)}</ul> : <p className="admin-empty">{s('draftsEmpty')}</p>}
    <p className="admin-footnote">{s('liveCount', {live: productResult.data.filter(p => p.status === 'active').length, total: productResult.data.length})}</p>
  </section>;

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
      <div className="admin-ring" role="img" aria-label={paceText}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs><linearGradient id="today-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="admin-ring-from"/><stop offset="1" className="admin-ring-to"/></linearGradient></defs>
          <circle cx="60" cy="60" r="52"/>
          {pace !== null && pace > 0 && <circle cx="60" cy="60" r="52" pathLength={100} stroke="url(#today-ring)" style={{'--p': Math.max(2, Math.round(Math.min(1, pace) * 100))} as React.CSSProperties}/>}
        </svg>
        <p><strong><AnimatedNumber value={today.visitors} format="number" delay={300}/></strong><span>{s('todayVisitors')}</span></p>
      </div>
      <p className="admin-today-pace">{paceText}</p>
      <dl className="admin-today-rows">
        <div><dt>{s('todayRevenue')}</dt><dd><AnimatedNumber value={today.revenue} format="money" delay={380}/></dd></div>
        <div><dt>{s('todayOrders')}</dt><dd><AnimatedNumber value={today.orders} format="number" delay={460}/></dd></div>
      </dl>
      {seesOrders && <Link href="/panel/siparisler" className="admin-today-link"><span>{s('todayOpen', {count: open.filter(o => o.status !== 'pending_payment').length})}</span><AdminIcon name="arrow"/></Link>}
    </section>}

      {seesOrders && <section className="admin-card ov-plan admin-bento-8" aria-labelledby="plan-title">
        <header className="admin-card-head">
          <h2 id="plan-title">{s('plan.title')}</h2>
          <nav className="admin-segments ov-plan-days" aria-label={s('plan.dayLabel')}>
            {([['', todayKey, 'today'], ['yarin', tomorrowKey, 'tomorrow']] as const).map(([plan, day, label]) => <Link key={label} href={planHref(plan)} scroll={false} aria-current={planDay === day ? 'page' : undefined}>
              {l(label)}<span>{plannedOn(day).length}</span>
            </Link>)}
          </nav>
        </header>
        <div className="ov-plan-slots">
          {slots.map(slot => <section key={slot.key} className="ov-slot" data-state={slotState(slot) || undefined} aria-label={formatWindow(slot.window!)}>
            <header>
              <span className="ov-slot-time">{formatWindow(slot.window!)}</span>
              {slotState(slot) && <span className={`ov-slot-tag ov-slot-${slotState(slot)}`}>{s(`plan.${slotState(slot)}`)}</span>}
              <span className="ov-slot-count">{s('plan.count', {count: slot.orders.length})}</span>
            </header>
            {slot.orders.length ? <ul>{slot.orders.map(planRow)}</ul> : <p className="ov-slot-empty">{s('plan.empty')}</p>}
          </section>)}
          {loose.map(group => <section key={group.key} className="ov-slot ov-slot-loose" aria-label={s(`plan.${group.key}`)}>
            <header>
              <span className="ov-slot-time">{group.key === 'pickup' && <AdminIcon name="store"/>}{s(`plan.${group.key}`)}</span>
              <span className="ov-slot-count">{s('plan.count', {count: group.orders.length})}</span>
            </header>
            <ul>{group.orders.map(planRow)}</ul>
          </section>)}
        </div>
        <p className="admin-footnote ov-plan-foot">
          <span>{s('plan.summary', {count: dayOrders.length, preparing: dayOrders.filter(o => o.status === 'preparing').length, ready: dayOrders.filter(o => o.status === 'out_for_delivery' || o.status === 'delivered').length})}</span>
          {planDay === todayKey && <Link href="/panel/siparisler?day=today" className="text-link">{s('plan.viewAll')}</Link>}
        </p>
      </section>}

      <section className={`admin-card ${analytics || seesOrders ? 'admin-bento-4' : 'admin-bento-6'}`} aria-labelledby="todo-title">
        <header className="admin-card-head"><h2 id="todo-title">{s('todoTitle')}</h2>{pendingTodo.length > 0 && <span className="ov-todo-total">{formatNumber(pendingTodo.reduce((sum, item) => sum + item.count, 0), locale)}</span>}</header>
        {pendingTodo.length ? <ul className="admin-todo">{pendingTodo.map(item => <li key={item.key} className={item.key === 'overdue' ? 'ov-todo-alert' : undefined}>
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

      {analytics && draftsCard('admin-bento-4')}

      {seesOrders && <section className={`admin-card ov-recent ${analytics ? 'admin-bento-12' : 'admin-bento-8'}`} aria-labelledby="recent-title">
        <header className="admin-card-head"><h2 id="recent-title">{s('recentOrders')}</h2><Link href="/panel/siparisler" className="text-link">{s('viewAll')}</Link></header>
        {recentResult.data.length ? <ul className="ov-orders">{recentResult.data.map(order => {
          const address = orderAddress(order.delivery_address), name = address.name || order.email;
          const items = order.store_order_items ?? [], window = parseWindowKey(address.window);
          return <li key={order.id} className="ov-order">
            <span className="ol-ref">
              <Link href={`/panel/siparisler/${order.id}`}>{order.is_test ? <><span className="ol-test">{l('testTag')}</span>{order.number}</> : `#${order.number}`}</Link>
              <small><time dateTime={order.created_at}>{placed.format(new Date(order.created_at))}</time></small>
            </span>
            <span className="ol-customer">
              <span className="admin-avatar-sm" aria-hidden="true">{name.charAt(0).toLocaleUpperCase(locale)}</span>
              <span><strong>{name}</strong><small>{itemLine(items)}{items.length > 1 && <> · {l('moreItems', {count: items.length - 1})}</>}</small></span>
            </span>
            <span className="ol-delivery">
              {order.fulfillment_method === 'pickup' ? <><strong><AdminIcon name="store"/>{l('pickup')}</strong><small>{dayLabel(address.date)}</small></>
                : <><strong className={address.date === todayKey ? 'ol-today' : undefined}>{dayLabel(address.date) || l('noDate')}{window && <span> · {formatWindow(window)}</span>}</strong><small>{[address.neighborhood, address.district].filter(Boolean).join(', ')}</small></>}
            </span>
            <span className="ol-status"><span className={`order-state order-state-${order.status}`}>{t(`orderStatus.${order.status}`)}</span></span>
            <span className="ol-total admin-num">{money(order.total_cents ?? 0, locale)}</span>
            <span className="admin-row-arrow" aria-hidden="true"><AdminIcon name="chevronRight"/></span>
          </li>;
        })}</ul> : <p className="admin-empty">{t('noOrders')}</p>}
      </section>}

      {!analytics && draftsCard(seesOrders ? 'admin-bento-4' : 'admin-bento-6')}
    </div>
  </>;
}
