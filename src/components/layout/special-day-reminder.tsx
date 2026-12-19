'use client';
import {useEffect, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {menuCategories} from '@/lib/menu-categories';
import {categoryHref} from '@/lib/collection-pages';
import {upcomingSpecialDay, type UpcomingDay} from '@/lib/special-day-calendar';

/**
 * A thin line above the header naming the nearest special day. It is worked out in the
 * browser, so a cached page still counts from the visitor's own today. It cannot be closed:
 * the reminder stays in view until the day has passed.
 */
export function SpecialDayReminder({deadline}: {deadline: string | null}) {
  const locale = useLocale();
  const t = useTranslations('Reminder');
  const c = useTranslations('CategoryMenu');
  const [day, setDay] = useState<UpcomingDay | null>(null);

  useEffect(() => {
    // Reading the date only after mount keeps server and client HTML the same.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDay(upcomingSpecialDay());
  }, []);

  if (!day) return null;
  const name = c(menuCategories.find(category => category.id === day.id)?.key ?? day.id);
  const headline = day.daysLeft === 0 ? t('today', {day: name}) : day.daysLeft === 1 ? t('tomorrow', {day: name}) : t('daysLeft', {day: name, count: day.daysLeft});
  const detail = day.urgent && deadline ? t('urgent', {time: deadline}) : t('cta');

  return <aside className={`day-reminder${day.urgent ? ' is-urgent' : ''}`} aria-label={t('label')}>
    <p><Icon name={day.urgent ? 'clock' : 'gift'} className="day-reminder-icon" width={15} height={15}/><strong>{headline}</strong><span className="day-reminder-sep" aria-hidden="true">·</span><span className="day-reminder-detail">{detail}</span>
      <Link href={categoryHref(day.id, locale)} className="day-reminder-link"><span>{t('link')}</span></Link></p>
  </aside>;
}

