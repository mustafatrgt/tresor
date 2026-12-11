import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {localized, storeSettings, whatsappHref} from '@/lib/settings';
import {redirect} from '@/i18n/navigation';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}: PageProps<'/[locale]/bakim'>) {
  const {locale} = await params, t = await getTranslations({locale, namespace: 'Maintenance'});
  return {title: t('title'), robots: {index: false, follow: false}};
}

/** Shown in place of every shop page while maintenance is on (the proxy rewrites to it). */
export default async function MaintenancePage({params}: PageProps<'/[locale]/bakim'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Maintenance'), settings = await storeSettings();
  if (!settings.maintenance) redirect({href: '/', locale});
  const title = localized(settings, 'maintenance_title', locale) || t('title'), message = localized(settings, 'maintenance_message', locale) || t('message');
  const whatsapp = whatsappHref(settings.whatsapp);
  const contact = [
    settings.contact_phone && {key: 'phone', label: t('phone'), value: settings.contact_phone, href: `tel:${settings.contact_phone.replace(/[^+\d]/g, '')}`},
    whatsapp && {key: 'whatsapp', label: 'WhatsApp', value: settings.whatsapp, href: whatsapp},
    settings.contact_email && {key: 'email', label: t('email'), value: settings.contact_email, href: `mailto:${settings.contact_email}`},
    settings.instagram && {key: 'instagram', label: 'Instagram', value: `@${settings.instagram}`, href: `https://instagram.com/${encodeURIComponent(settings.instagram)}`}
  ].filter(item => !!item);
  return <main id="main" className="maintenance-page">
    <div className="maintenance-inner">
      <Image src="/images/logo.webp" alt="Trésor — L’art d’offrir" width={852} height={371} className="maintenance-logo" priority/>
      <span className="maintenance-rule" aria-hidden="true"/>
      <h1>{title}</h1>
      <p>{message}</p>
      {contact.length > 0 && <dl className="maintenance-contact">{contact.map(item => <div key={item.key}><dt>{item.label}</dt><dd><a href={item.href} rel={item.key === 'instagram' || item.key === 'whatsapp' ? 'noopener' : undefined}>{item.value}</a></dd></div>)}</dl>}
    </div>
  </main>;
}
