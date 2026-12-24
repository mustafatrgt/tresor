import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {AdminPageHeader} from '@/components/admin/page-header';
import {PaymentsForm} from '@/components/admin/payments-form';
import {bankAccounts, defaultSettings} from '@/lib/settings';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** Payment methods offered at checkout and the store VAT rate. Owners only; the database checks the same rule. */
export default async function PaymentSettingsPage({params}: PageProps<'/[locale]/panel/odeme-ayarlari'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.owner) return redirect({href: '/panel', locale});
  const t = await getTranslations('Payments');
  const {data, error} = await session.client.from('store_settings').select('*').maybeSingle();
  const header = <AdminPageHeader title={t('title')} intro={t('intro')}/>;
  if (error || !data || typeof data.sales_live !== 'boolean') return <>{header}<p className="notice" role="alert">{t('setup')}</p></>;
  const settings = {...defaultSettings, ...data};
  return <>{header}<PaymentsForm settings={settings} accounts={bankAccounts(settings)}/></>;
}
