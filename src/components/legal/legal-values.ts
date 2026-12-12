import 'server-only';
import {getTranslations} from 'next-intl/server';
import {legalUpdated, legalValues} from '@/lib/legal-pages';
import {storeSettings} from '@/lib/settings';

/** The update date in the reader's language, e.g. "13 Aralık 2026". */
export const legalDate = (locale: string) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'tr-TR', {dateStyle: 'long', timeZone: 'Europe/Istanbul'}).format(new Date(`${legalUpdated}T12:00:00+03:00`));

/** The values the legal texts name: seller facts, the shop's contact settings, and placeholders for what is missing. */
export async function loadLegalValues(locale: string) {
  const [t, settings] = await Promise.all([getTranslations({locale, namespace: 'Legal'}), storeSettings()]);
  const values = legalValues({email: settings.contact_email, phone: settings.contact_phone}, field => t(`placeholder.${field}`), legalDate(locale));
  return {...values, pickup: t('placeholder.pickup'), pendingCancel: t('placeholder.pendingCancel'), transferBasis: t('placeholder.transferBasis'), logRetention: t('placeholder.logRetention')};
}
