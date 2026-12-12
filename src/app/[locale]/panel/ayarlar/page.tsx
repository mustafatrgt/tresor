import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {AdminPageHeader} from '@/components/admin/page-header';
import {SettingsForm} from '@/components/admin/settings-form';
import {defaultSettings} from '@/lib/settings';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** Shop-wide switches and contact details. Owners only; the database checks the same rule. */
export default async function SettingsPage({params}: PageProps<'/[locale]/panel/ayarlar'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session?.owner) return redirect({href: '/panel', locale});
  const t = await getTranslations('Settings');
  // Read fresh, not from the shop's cache, so the form always shows what was saved last.
  const {data, error} = await session.client.from('store_settings').select('*').maybeSingle();
  const header = <AdminPageHeader title={t('title')} intro={t('intro')}/>;
  if (error) return <>{header}<p className="notice" role="alert">{t('setup')}</p></>;
  const settings = {...defaultSettings, ...data};
  const updated = data?.updated_at && data.updated_by ? new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul'}).format(new Date(data.updated_at)) : null;
  return <>{header}<SettingsForm settings={settings} updated={updated}/></>;
}
