'use client';
import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {menuCategories} from '@/lib/menu-categories';
import {upcomingSpecialDay, type UpcomingDay} from '@/lib/special-day-calendar';

const storageKey = (day: UpcomingDay) => `tresor:reminder-closed:${day.id}:${day.date}`;

/**
 * A thin line above the header naming the nearest special day. It is worked out in the
 * browser, so a cached page still counts from the visitor's own today; closing it hides
 * that day's reminder for good.
 */
export function SpecialDayReminder({deadline}: {deadline: string | null}) {
  const t = useTranslations('Reminder');
  const c = useTranslations('CategoryMenu');
  const [day, setDay] = useState<UpcomingDay | null>(null);

  useEffect(() => {
    const next = upcomingSpecialDay();
    // Reading the date and storage only after mount keeps server and client HTML the same.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (next && !localStorage.getItem(storageKey(next))) setDay(next);
  }, []);

  if (!day) return null;
  const name = c(menuCategories.find(category => category.id === day.id)?.key ?? day.id);
  const close = () => { localStorage.setItem(storageKey(day), '1'); setDay(null); };
  const headline = day.daysLeft === 0 ? t('today', {day: name}) : day.daysLeft === 1 ? t('tomorrow', {day: name}) : t('daysLeft', {day: name, count: day.daysLeft});
  const detail = day.urgent && deadline ? t('urgent', {time: deadline}) : t('cta');

  return <aside className={`day-reminder${day.urgent ? ' is-urgent' : ''}`} aria-label={t('label')}>
    <p><Icon name={day.urgent ? 'clock' : 'gift'} className="day-reminder-icon" width={15} height={15}/><strong>{headline}</strong><span className="day-reminder-sep" aria-hidden="true">·</span><span className="day-reminder-detail">{detail}</span>
      <Link href={{pathname: '/koleksiyonlar', query: {category: day.id}}} className="day-reminder-link">{t('link')}<Icon name="arrow" width={13} height={13}/></Link></p>
    <button type="button" className="day-reminder-close" onClick={close} aria-label={t('close')}><Icon name="close" width={14} height={14}/></button>
  </aside>;
}

