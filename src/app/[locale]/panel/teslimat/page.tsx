import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {DeliveryAreas, type DeliveryArea} from '@/components/admin/delivery-areas';
import {AdminPageHeader} from '@/components/admin/page-header';
import {DeliveryHours} from '@/components/admin/delivery-hours';
import {PickupDiscount} from '@/components/admin/pickup-discount';
import {DeliveryPricing} from '@/components/admin/delivery-pricing';
import {readDistancePricing} from '@/lib/delivery-fee';
import {DEFAULT_PICKUP_DISCOUNT, readPickupDiscount} from '@/lib/delivery';
import {readCutoff, readWindows} from '@/lib/commerce/delivery-windows';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function DeliveryAreasPage({params}: PageProps<'/[locale]/panel/teslimat'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session) return redirect({href: '/panel', locale});
  const t = await getTranslations('DeliveryAdmin'), a = await getTranslations('Admin'), s = await getTranslations('AdminShell');
  const header = <AdminPageHeader section={s('groupOperations')} title={t('title')} intro={t('intro')}/>;
  // The API returns at most 1000 rows per request, so neighbourhoods are read in pages.
  const areas: DeliveryArea[] = [];
  for (let from = 0; ; from += 1000) {
    const {data, error} = await session.client.from('store_delivery_areas').select('id,city,district,neighborhood,active')
      .order('city').order('district').order('id').range(from, from + 999);
    if (error) return <>{header}<p className="notice" role="alert">{a('loadError')}</p></>;
    areas.push(...data);
    if (data.length < 1000 || from > 20000) break;
  }
  // select('*') keeps the page working before the delivery hours migration is applied.
  const {data: settings} = await session.client.from('store_settings').select('*').maybeSingle();
  const canEdit = session.can('delivery.manage');
  return <>{header}
    <DeliveryHours windows={readWindows(settings && 'delivery_windows' in settings ? settings.delivery_windows : undefined)}
      cutoff={readCutoff(settings && 'delivery_cutoff_minutes' in settings ? settings.delivery_cutoff_minutes : undefined)} canEdit={canEdit}/>
    <DeliveryPricing pricing={readDistancePricing(settings ?? {})} canEdit={canEdit}/>
    <PickupDiscount cents={settings && 'pickup_discount_cents' in settings ? readPickupDiscount(settings.pickup_discount_cents) : DEFAULT_PICKUP_DISCOUNT} canEdit={canEdit}/>
    <DeliveryAreas areas={areas} canEdit={canEdit}/>
  </>;
}
