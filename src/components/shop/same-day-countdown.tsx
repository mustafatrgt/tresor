'use client';
import {useSyncExternalStore} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

function subscribeSecond(callback: () => void) {const timer = window.setInterval(callback, 1000); return () => window.clearInterval(timer);}
/** Seconds past midnight in Istanbul. */
function istanbulSeconds() {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'}).format(new Date()).split(':').map(Number);
  return h * 3600 + m * 60 + s;
}
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Time left to order for same-day delivery, ticking each second against Istanbul time. The server and the first
 * paint show the plain "last order 18:00" line, so the markup matches; after the deadline it says delivery is tomorrow.
 */
export function SameDayCountdown({deadline}: {deadline: string}) {
  const t = useTranslations('ProductDelivery'), now = useSyncExternalStore(subscribeSecond, istanbulSeconds, () => null);
  const [h, m] = deadline.split(':').map(Number), left = now === null ? null : h * 3600 + m * 60 - now;
  if (left === null) return <p className="product-delivery-note"><Icon name="clock"/><span>{t.rich('compact', {time: deadline, strong: chunks => <strong>{chunks}</strong>})}</span></p>;
  if (left <= 0) return <p className="product-delivery-note" data-tone="closed"><Icon name="clock"/><span>{t.rich('closed', {time: deadline, strong: chunks => <strong>{chunks}</strong>})}</span></p>;
  const hours = Math.floor(left / 3600), minutes = Math.floor(left % 3600 / 60), seconds = left % 60;
  return <p className="product-delivery-note same-day-countdown">
    <Icon name="clock"/>
    <span className="same-day-countdown-label">{t.rich('countdown', {time: deadline, strong: chunks => <strong>{chunks}</strong>})}</span>
    <span className="same-day-countdown-time" role="timer" aria-label={t('left', {hours, minutes})}>
      {[[hours, t('h')], [minutes, t('m')], [seconds, t('s')]].map(([value, unit], index) => <span key={index} aria-hidden="true"><b>{pad(value as number)}</b><i>{unit}</i></span>)}
    </span>
  </p>;
}

/**
 * "Today at your door" over the product photo until the same-day deadline (Istanbul time), then "Tomorrow at your
 * door" until midnight, when it turns back. Nothing is drawn on the server, so the label never shows the wrong day.
 */
export function DeliveryDayBadge({deadline}: {deadline: string}) {
  const t = useTranslations('ProductDelivery'), now = useSyncExternalStore(subscribeSecond, istanbulSeconds, () => null);
  if (now === null) return null;
  const [h, m] = deadline.split(':').map(Number), today = now < h * 3600 + m * 60;
  return <p className="delivery-day-badge" data-day={today ? 'today' : 'tomorrow'}>
    <Icon name="courier"/>
    <span><strong>{t(today ? 'badgeToday' : 'badgeTomorrow')}</strong><small>{today ? t('badgeUntil', {time: deadline}) : t('badgeAfter')}</small></span>
  </p>;
}
