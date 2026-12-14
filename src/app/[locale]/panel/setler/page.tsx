import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {money} from '@/lib/catalog';
import {adminProductImage} from '@/lib/admin/product-image';
import {AdminPageHeader} from '@/components/admin/page-header';
import {AdminIcon} from '@/components/admin/admin-nav';
import {SetForm, type SetOption, type SetRow} from '@/components/admin/set-form';
import {Thumb} from '@/components/admin/stat';
import {deleteSet, setProductKind} from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function SetsPage({params}: PageProps<'/[locale]/panel/setler'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) redirect({href: '/panel', locale});
  const s = await getTranslations('AdminShell'), a = await getTranslations('Admin');
  const canEdit = session!.can('catalog.edit');
  const [productResult, setResult] = await Promise.all([
    session!.client.from('store_products').select('id,slug,status,kind,price_cents,sku,presentation,store_product_translations(locale,name),store_product_media(path,position)').is('deleted_at', null).neq('status', 'archived').order('created_at', {ascending: false}),
    session!.client.from('store_product_sets').select('id,product_id,name_tr,name_en,price_cents,active,featured,position,store_product_set_items(addon_id,quantity)').order('position').order('created_at')
  ]);
  const header = <AdminPageHeader title={s('sets')} intro={s('setsIntro')}/>;
  if (productResult.error) return <>{header}<p className="notice" role="alert">{a('loadError')}</p></>;
  const nameOf = (row: {store_product_translations: {locale: string; name: string}[]; sku: string}) => row.store_product_translations.find(x => x.locale === locale)?.name ?? row.store_product_translations.find(x => x.locale === 'tr')?.name ?? row.sku;
  const option = (row: typeof productResult.data[number]): SetOption => ({id: row.id, name: nameOf(row), price: row.price_cents, status: row.status});
  const addonRows = productResult.data.filter(p => p.kind === 'addon'), mainRows = productResult.data.filter(p => p.kind !== 'addon');
  const addons = addonRows.map(option), mains = mainRows.map(option);
  const byId = new Map(productResult.data.map(p => [p.id, p]));
  // Before the migration runs the table is missing; the page then explains the next step instead of failing.
  const sets: SetRow[] | null = setResult.error ? null : setResult.data.map(row => ({id: row.id, product_id: row.product_id, name_tr: row.name_tr, name_en: row.name_en, price_cents: row.price_cents, active: row.active, featured: row.featured, items: row.store_product_set_items}));
  const partsOf = (set: SetRow) => (byId.get(set.product_id)?.price_cents ?? 0) + set.items.reduce((sum, i) => sum + (byId.get(i.addon_id)?.price_cents ?? 0) * i.quantity, 0);
  // Single balloons, plush toys and candles listed as main products; bundles ("… - Çiçek - Balon", "… + Peluş") are left alone.
  const looksLikeAddon = (name: string) => /(^|\s)(balon|balloon|peluş|plush|mum|candle|ayıcık|teddy)/i.test(name) && !/[,+]|\s-\s|paket|kutu|set\b|tatlı|cheesecake|tiramisu|kek|vin/i.test(name);
  const candidates = mainRows.filter(p => p.status !== 'archived' && looksLikeAddon(nameOf(p)));

  return <>
    {header}
    {!sets && <section className="admin-hero"><div className="admin-setup"><h2>{s('setupTitle')}</h2><p>{s('setupText')}</p></div></section>}

    <section className="admin-card" aria-labelledby="addons-title">
      <header className="admin-card-head"><div><h2 id="addons-title">{s('addonsTitle')}</h2><p className="admin-muted">{s('addonsIntro')}</p></div></header>
      {addonRows.length ? <ul className="admin-addon-list">{addonRows.map(p => <li key={p.id}>
        <Thumb src={adminProductImage(p)} size={48}/>
        <div><strong>{nameOf(p)}</strong><small>{money(p.price_cents, locale)}{p.status !== 'active' && <> · {a('draft')}</>}</small></div>
        {canEdit && <form action={setProductKind}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="kind" value="gift"/><button className="admin-ghost-button">{s('makeMain')}</button></form>}
      </li>)}</ul> : <p className="admin-empty">{s('addonsEmpty')}</p>}
      {canEdit && candidates.length > 0 && <div className="admin-suggest">
        <p><AdminIcon name="alert"/>{s('addonCandidates')}</p>
        <ul>{candidates.map(p => <li key={p.id}>
          <Thumb src={adminProductImage(p)} size={32}/><span>{nameOf(p)}</span>
          <form action={setProductKind}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="kind" value="addon"/><button className="admin-ghost-button">{s('makeAddon')}</button></form>
        </li>)}</ul>
      </div>}
    </section>

    {sets && <div className="admin-columns admin-columns-form">
      {canEdit && <section className="admin-card" aria-labelledby="new-set">
        <header className="admin-card-head"><h2 id="new-set">{s('set.new')}</h2></header>
        <SetForm mains={mains} addons={addons}/>
      </section>}
      <section className="admin-card admin-card-flush" aria-labelledby="set-list">
        <header className="admin-card-head"><h2 id="set-list">{s('set.list')}</h2></header>
        {sets.length ? <ul className="admin-sets">{sets.map(set => {
          const main = byId.get(set.product_id), parts = partsOf(set), saving = parts > set.price_cents ? Math.round((1 - set.price_cents / parts) * 100) : 0;
          return <li key={set.id}><details>
            <summary>
              <span className="admin-set-visual">
                <Thumb src={main ? adminProductImage(main) : null} size={56}/>
                <span className="admin-set-addons">{set.items.slice(0, 3).map(i => { const addon = byId.get(i.addon_id); return <Thumb key={i.addon_id} src={addon ? adminProductImage(addon) : null} size={26}/>; })}</span>
              </span>
              <span className="admin-set-copy"><strong>{locale === 'en' ? set.name_en : set.name_tr}</strong>
                <small>{[main ? nameOf(main) : '?', ...set.items.map(i => { const addon = byId.get(i.addon_id); return `${i.quantity > 1 ? i.quantity + ' × ' : ''}${addon ? nameOf(addon) : '?'}`; })].join(' + ')}</small></span>
              <span className="admin-set-price"><s>{money(parts, locale)}</s><strong>{money(set.price_cents, locale)}</strong>{saving > 0 && <small>{s('set.saving', {percent: saving})}</small>}</span>
              <span className="admin-set-flags">
                <span className={`admin-badge ${set.active ? 'admin-badge-active' : 'admin-badge-paused'}`}>{s(set.active ? 'set.live' : 'set.hidden')}</span>
                {set.featured && set.active && <span className="admin-badge">{s('set.onHome')}</span>}
              </span>
              <span className="admin-chevron" aria-hidden="true"/>
            </summary>
            {canEdit && <div className="admin-coupon-body">
              <SetForm set={set} mains={mains} addons={addons}/>
              <div className="admin-coupon-actions">
                {main && <Link className="admin-ghost-button" href={{pathname: `/urun/${main.slug}`, query: {set: set.id}}} target="_blank">{s('set.preview')}</Link>}
                <form action={deleteSet}><input type="hidden" name="id" value={set.id}/><button className="admin-danger-link"><AdminIcon name="trash"/>{s('set.delete')}</button></form>
              </div>
            </div>}
          </details></li>;
        })}</ul> : <div className="admin-empty-state"><AdminIcon name="sets"/><p>{s('set.empty')}</p></div>}
      </section>
    </div>}
  </>;
}
