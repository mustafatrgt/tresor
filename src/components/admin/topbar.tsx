import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/panel-navigation';
import {AdminIcon} from './admin-nav';
import {CommandTrigger} from './command-palette';

/** Hour and date in the shop's time zone (Istanbul), read once per request. */
function shopNow(locale: string) {
  const now = new Date(), tag = locale === 'tr' ? 'tr-TR' : 'en-GB';
  const hour = Number(new Intl.DateTimeFormat('en-GB', {hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Istanbul'}).format(now));
  return {hour, date: new Intl.DateTimeFormat(tag, {weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul'}).format(now)};
}

/** Work-area toolbar: greeting and date on the left, the command palette and the most common action on the right. */
export async function AdminTopbar({locale, canEdit}: {locale: string; canEdit: boolean}) {
  const t = await getTranslations('AdminShell'), {hour, date} = shopNow(locale);
  const greeting = hour < 5 ? 'greetNight' : hour < 12 ? 'greetMorning' : hour < 18 ? 'greetAfternoon' : hour < 23 ? 'greetEvening' : 'greetNight';
  return <div className="admin-topbar">
    <p className="admin-greeting"><strong>{t(greeting)}</strong><span>{date}</span></p>
    <div className="admin-topbar-actions">
      <CommandTrigger/>
      {canEdit && <Link href="/panel/urun-ekle" className="button admin-topbar-cta"><AdminIcon name="newProduct"/>{t('newProduct')}</Link>}
    </div>
  </div>;
}
