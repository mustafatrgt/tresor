import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {formatNumber} from '@/lib/admin/format';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {CouponForm, type CouponRow} from '@/components/admin/coupon-form';
import {deleteCoupon, setCouponActive} from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

type State = 'active' | 'scheduled' | 'expired' | 'paused' | 'used_up';
const stateOf = (c: CouponRow, used: number, now: number): State =>
  !c.active ? 'paused' : c.ends_at && Date.parse(c.ends_at) <= now ? 'expired' : Date.parse(c.starts_at) > now ? 'scheduled' : c.usage_limit !== null && used >= c.usage_limit ? 'used_up' : 'active';

export default async function CouponsPage({params}: PageProps<'/[locale]/panel/kuponlar'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.can('coupons.manage')) redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), canEdit = session!.can('coupons.manage');
  const [coupons, uses] = await Promise.all([
    session!.client.from('store_coupons').select('*').order('active', {ascending: false}).order('starts_at', {ascending: false}),
    session!.client.from('store_coupon_redemptions').select('coupon_id,store_orders(status,discount_cents)').limit(10000)
  ]);
  const header = <AdminPageHeader title={s('coupons')} intro={s('couponsIntro')}/>;
  if (coupons.error) return <>{header}<p className="notice" role="alert">{s('coupon.loadError')}</p></>;
  // Cancelled orders give their use back, as in the database rule.
  const usedBy = new Map<string, number>();
  for (const row of uses.data ?? []) {
    const order = Array.isArray(row.store_orders) ? row.store_orders[0] : row.store_orders;
    if (row.coupon_id && order?.status !== 'cancelled') usedBy.set(row.coupon_id, (usedBy.get(row.coupon_id) ?? 0) + 1);
  }
  const now = new Date().getTime(), list = coupons.data as CouponRow[];
  const date = new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Istanbul'});
  const value = (c: CouponRow) => c.kind === 'percent' ? s('coupon.percentOff', {value: c.value}) : s('coupon.amountOff', {amount: money(c.value, locale)});
  const live = list.filter(c => stateOf(c, usedBy.get(c.id) ?? 0, now) === 'active').length;
  return <>
    {header}
    <div className="admin-columns admin-columns-form">
      {canEdit && <section className="admin-card" aria-labelledby="new-coupon">
        <header className="admin-card-head"><h2 id="new-coupon">{s('coupon.new')}</h2></header>
        <CouponForm/>
      </section>}
      <section className="admin-card admin-card-flush" aria-labelledby="coupon-list">
        <header className="admin-card-head"><h2 id="coupon-list">{s('coupon.list')}</h2><p className="admin-muted">{s('coupon.liveCount', {count: live})}</p></header>
        {list.length ? <ul className="admin-coupons">{list.map(c => {
          const used = usedBy.get(c.id) ?? 0, state = stateOf(c, used, now);
          return <li key={c.id}>
            <details>
              <summary>
                <span className="admin-coupon-code"><code className="admin-code">{c.code}</code>{c.note && <small>{c.note}</small>}</span>
                <span className="admin-coupon-value"><strong>{value(c)}</strong><small>{c.minimum_cents ? s('coupon.minimumShort', {amount: money(c.minimum_cents, locale)}) : s('coupon.noMinimum')}{c.once_per_customer && <> · {s('coupon.onceShort')}</>}</small></span>
                <span className="admin-coupon-use">
                  <span>{c.usage_limit ? s('coupon.usedOf', {used: formatNumber(used, locale), limit: formatNumber(c.usage_limit, locale)}) : s('coupon.used', {used: formatNumber(used, locale)})}</span>
                  {c.usage_limit ? <span className="admin-meter" aria-hidden="true"><span style={{width: `${Math.min(100, (used / c.usage_limit) * 100)}%`}}/></span> : null}
                </span>
                <span className="admin-coupon-dates admin-muted">{c.ends_at ? s('coupon.range', {from: date.format(new Date(c.starts_at)), to: date.format(new Date(c.ends_at))}) : s('coupon.from', {from: date.format(new Date(c.starts_at))})}</span>
                <span className={`admin-badge admin-badge-${state}`}>{s(`coupon.states.${state}`)}</span>
                <span className="admin-chevron" aria-hidden="true"/>
              </summary>
              {canEdit && <div className="admin-coupon-body">
                <CouponForm coupon={c}/>
                <div className="admin-coupon-actions">
                  <form action={setCouponActive}><input type="hidden" name="id" value={c.id}/><input type="hidden" name="active" value={String(!c.active)}/><button className="button button-outline">{s(c.active ? 'coupon.pause' : 'coupon.resume')}</button></form>
                  <form action={deleteCoupon}><input type="hidden" name="id" value={c.id}/><button className="admin-danger-link"><AdminIcon name="trash"/>{s(used ? 'coupon.archive' : 'coupon.delete')}</button></form>
                </div>
              </div>}
            </details>
          </li>;
        })}</ul> : <div className="admin-empty-state"><AdminIcon name="coupons"/><p>{s('coupon.empty')}</p></div>}
      </section>
    </div>
  </>;
}
