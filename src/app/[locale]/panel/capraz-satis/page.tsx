import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {AdminSubmit} from '@/components/admin/submit';
import {AdminPageHeader} from '@/components/admin/page-header';
import {saveCrossSell} from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function CrossSellsPage({params}: PageProps<'/[locale]/panel/capraz-satis'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const t = await getTranslations('Admin'), s = await getTranslations('AdminShell');
  const [productResult, ruleResult] = await Promise.all([
    session.client.from('store_products').select('id,status,store_product_translations(locale,name)').is('deleted_at', null).order('created_at'),
    session.client.from('store_cross_sells').select('id,source_product_id,target_product_id,placement,active').order('priority')
  ]);
  const header = <AdminPageHeader section={s('groupCatalog')} title={s('crossSells')} intro={t('crossSellIntro')}/>;
  if (productResult.error || ruleResult.error) return <>{header}<p className="notice" role="alert">{t('loadError')}</p></>;
  const catalogue = productResult.data, rules = ruleResult.data;
  const nameOf = (id: string) => {const row = catalogue.find(product => product.id === id); return row?.store_product_translations.find(item => item.locale === locale)?.name ?? row?.store_product_translations[0]?.name ?? id;};
  const options = catalogue.map(product => <option key={product.id} value={product.id}>{nameOf(product.id)}</option>);
  return <>
    {header}
    <div className="admin-columns admin-columns-form">
      {session.can('catalog.edit') && <section className="admin-card">
        <header className="admin-card-head"><h2>{s('newRule')}</h2></header>
        <form action={saveCrossSell} className="admin-cross-form">
          <label className="field">{t('source')}<select name="source" required>{options}</select></label>
          <label className="field">{t('target')}<select name="target" required>{options}</select></label>
          <label className="field">{t('placement')}<select name="placement">{(['product', 'cart', 'checkout'] as const).map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>
          <AdminSubmit label={t('save')} pendingLabel={t('pending')}/>
        </form>
      </section>}
      <section className="admin-card">
        <header className="admin-card-head"><h2>{s('rules')}</h2></header>
        {rules.length ? <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th scope="col">{t('source')}</th><th scope="col">{t('target')}</th><th scope="col">{t('placement')}</th></tr></thead>
          <tbody>{rules.map(rule => <tr key={rule.id}><td>{nameOf(rule.source_product_id)}</td><td>{nameOf(rule.target_product_id)}</td><td><span className="admin-badge">{t(rule.placement as 'product' | 'cart' | 'checkout')}</span></td></tr>)}</tbody>
        </table></div> : <p className="admin-empty">{s('noRules')}</p>}
      </section>
    </div>
  </>;
}
