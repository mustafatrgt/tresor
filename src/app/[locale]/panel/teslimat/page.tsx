import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/navigation';
import {staffSession} from '@/lib/supabase/server';
import {DeliveryAreaForm} from '@/components/admin/delivery-area-form';
import {AdminPageHeader} from '@/components/admin/page-header';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function DeliveryAreasPage({params}: PageProps<'/[locale]/panel/teslimat'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const t = await getTranslations('DeliveryAdmin'), a = await getTranslations('Admin'), s = await getTranslations('AdminShell');
  const {data, error} = await session.client.from('store_delivery_areas').select('id,city,district,active').order('city').order('district');
  const header = <AdminPageHeader section={s('groupOperations')} title={t('title')} intro={t('intro')}/>;
  if (error) return <>{header}<p className="notice" role="alert">{a('loadError')}</p></>;
  // Mahalleler ilçe bazında açılıp kapanır; bir ilçe ancak tüm mahalleleri açıksa açık sayılır.
  const groups = Array.from(new Set(data.map(area => `${area.city}|${area.district}`))).map(key => {
    const rows = data.filter(area => `${area.city}|${area.district}` === key);
    return {city: rows[0].city, district: rows[0].district, active: rows.every(area => area.active), count: rows.length};
  });
  return <>
    {header}
    <section className="admin-card">
      {session.can('delivery.manage')
        ? <div className="delivery-admin-list">{groups.map(group => <DeliveryAreaForm key={`${group.city}-${group.district}`} {...group}/>)}</div>
        : <p className="admin-empty">{t('readOnly')}</p>}
    </section>
  </>;
}
