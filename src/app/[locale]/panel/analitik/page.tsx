import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {change, loadAnalytics, readPeriod} from '@/lib/admin/analytics';
import {formatNumber, formatPercent, longDay, shortDay, statImage} from '@/lib/admin/format';
import {AdminPageHeader} from '@/components/admin/page-header';
import {PeriodControls} from '@/components/admin/period-controls';
import {AnimatedNumber, BarList, Heatmap, SegmentBar, TrendChart} from '@/components/admin/charts';
import {Delta, Thumb} from '@/components/admin/stat';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function AnalyticsPage({params, searchParams}: PageProps<'/[locale]/panel/analitik'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('analytics.view')) redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), t = await getTranslations('Admin');
  const {days, tests} = readPeriod(await searchParams);
  const data = await loadAnalytics(session!.client, days, tests, locale);
  const header = <AdminPageHeader title={s('analytics')} intro={data ? s('rangeLabel', {from: longDay(data.from, locale), to: longDay(data.to, locale)}) : s('analyticsIntro')} actions={<PeriodControls base="/panel/analitik" days={days} tests={tests}/>}/>;
  if (!data) return <>{header}<section className="admin-hero"><div className="admin-setup"><h2>{s('setupTitle')}</h2><p>{s('setupText')}</p></div></section></>;
  const {current: cur, previous: prev} = data;
  const tiles = [
    {key: 'visitors', value: cur.visitors, delta: change(cur.visitors, prev.visitors)},
    {key: 'views', value: cur.views, delta: change(cur.views, prev.views)},
    {key: 'productViewers', value: cur.product_viewers, delta: change(cur.product_viewers, prev.product_viewers)},
    {key: 'carts', value: cur.carts, delta: change(cur.carts, prev.carts)},
    {key: 'orders', value: cur.orders, delta: change(cur.orders, prev.orders)}
  ];
  const sourceName = (source: string) => source || s('sourceDirect');
  const kindName = (kind: string) => s(`kinds.${kind === 'addon' ? 'addon' : kind === 'gift' ? 'gift' : 'standard'}`);
  return <>
    {header}
    <dl className="admin-tiles">{tiles.map((tile, i) => <div key={tile.key}><dt>{s(`tile.${tile.key}`)}</dt><dd><strong><AnimatedNumber value={tile.value} format="number" delay={i * 70}/></strong><Delta value={tile.delta}/></dd></div>)}
      <div><dt>{s('tile.conversion')}</dt><dd><strong><AnimatedNumber value={cur.visitors ? cur.orders / cur.visitors : 0} format="percent" delay={350}/></strong><Delta value={change(cur.visitors ? cur.orders / cur.visitors : 0, prev.visitors ? prev.orders / prev.visitors : 0)}/></dd></div>
    </dl>

    <section className="admin-card" aria-labelledby="visitors-title">
      <header className="admin-card-head"><h2 id="visitors-title">{s('visitorsTitle')}</h2><p className="admin-muted">{s('visitorsNote')}</p></header>
      <TrendChart title={s('visitorsTitle')} format="number" currentLabel={s('thisPeriod')} previousLabel={s('previousPeriod')} height={220}
        points={data.series.map((d, i) => ({label: shortDay(d.day, locale), full: longDay(d.day, locale), value: d.visitors, previous: data.previous_series[i]?.visitors ?? 0}))}/>
    </section>

    <div className="admin-grid admin-grid-wide">
      <section className="admin-card" aria-labelledby="heat-title">
        <header className="admin-card-head"><h2 id="heat-title">{s('heatTitle')}</h2></header>
        <Heatmap cells={data.heatmap} empty={s('noVisits')}/>
      </section>
      <section className="admin-card" aria-labelledby="sources-title">
        <header className="admin-card-head"><h2 id="sources-title">{s('sourcesTitle')}</h2></header>
        <BarList empty={s('noVisits')} rows={data.referrers.map(r => ({key: r.source || 'direct', label: <span>{sourceName(r.source)}</span>, value: r.visitors}))}/>
      </section>
    </div>

    <div className="admin-grid admin-grid-3">
      <section className="admin-card" aria-labelledby="devices-title">
        <header className="admin-card-head"><h2 id="devices-title">{s('devicesTitle')}</h2></header>
        <SegmentBar empty={s('noVisits')} segments={(['mobile', 'desktop', 'tablet'] as const).map(device => ({key: device, label: s(`devices.${device}`), value: data.devices.find(d => d.device === device)?.visitors ?? 0}))}/>
      </section>
      <section className="admin-card" aria-labelledby="locales-title">
        <header className="admin-card-head"><h2 id="locales-title">{s('localesTitle')}</h2></header>
        <SegmentBar empty={s('noVisits')} segments={(['tr', 'en'] as const).map(code => ({key: code, label: s(`locales.${code}`), value: data.locales.find(l => l.locale === code)?.visitors ?? 0}))}/>
      </section>
      <section className="admin-card" aria-labelledby="fulfil-title">
        <header className="admin-card-head"><h2 id="fulfil-title">{s('fulfilmentTitle')}</h2></header>
        <SegmentBar empty={s('noOrdersPeriod')} segments={(['delivery', 'pickup'] as const).map(method => ({key: method, label: s(`fulfilment.${method}`), value: data.fulfillment.find(f => f.method === method)?.orders ?? 0}))}/>
      </section>
    </div>

    <section className="admin-card" aria-labelledby="products-title">
      <header className="admin-card-head"><h2 id="products-title">{s('productTableTitle')}</h2><p className="admin-muted">{s('productTableNote')}</p></header>
      {data.products.length ? <div className="admin-table-wrap"><table className="admin-table admin-table-products">
        <thead><tr>
          <th scope="col">{s('colProduct')}</th><th scope="col" className="admin-num">{s('colViews')}</th><th scope="col" className="admin-num">{s('colViewers')}</th>
          <th scope="col" className="admin-num">{s('colCarts')}</th><th scope="col" className="admin-num">{s('colCartRate')}</th><th scope="col" className="admin-num">{s('colUnits')}</th><th scope="col" className="admin-num">{s('colRevenue')}</th>
        </tr></thead>
        <tbody>{data.products.map(p => <tr key={p.id}>
          <th scope="row"><span className="admin-product-cell"><Thumb src={statImage(p)} size={36}/><span><strong>{p.name}</strong><small>{kindName(p.kind)}{p.status !== 'active' && <> · {t(p.status === 'draft' ? 'draft' : 'archived')}</>}</small></span></span></th>
          <td className="admin-num">{formatNumber(p.views, locale)}</td>
          <td className="admin-num">{formatNumber(p.viewers, locale)}</td>
          <td className="admin-num">{formatNumber(p.carts, locale)}</td>
          <td className="admin-num">{p.viewers ? formatPercent(Math.min(1, p.carts / p.viewers), locale) : '—'}</td>
          <td className="admin-num">{formatNumber(p.units, locale)}</td>
          <td className="admin-num">{money(p.revenue, locale)}</td>
        </tr>)}</tbody>
      </table></div> : <p className="admin-empty">{s('interestEmpty')}</p>}
    </section>

    <div className="admin-grid admin-grid-wide">
      <section className="admin-card" aria-labelledby="pages-title">
        <header className="admin-card-head"><h2 id="pages-title">{s('pagesTitle')}</h2></header>
        <BarList empty={s('noVisits')} rows={data.pages.map(page => ({key: page.path, label: <code className="admin-path">{page.path}</code>, value: page.views, note: s('pageVisitors', {count: page.visitors})}))}/>
      </section>
      <section className="admin-card" aria-labelledby="coupons-title">
        <header className="admin-card-head"><h2 id="coupons-title">{s('couponUseTitle')}</h2></header>
        {data.coupons.length ? <table className="admin-table"><thead><tr><th scope="col">{s('colCode')}</th><th scope="col" className="admin-num">{s('colOrders')}</th><th scope="col" className="admin-num">{s('colDiscount')}</th></tr></thead>
          <tbody>{data.coupons.map(c => <tr key={c.code}><th scope="row"><code className="admin-code">{c.code}</code></th><td className="admin-num">{formatNumber(c.orders, locale)}</td><td className="admin-num">{money(c.discount, locale)}</td></tr>)}</tbody></table>
          : <p className="admin-empty">{s('couponUseEmpty')}</p>}
      </section>
    </div>
  </>;
}
