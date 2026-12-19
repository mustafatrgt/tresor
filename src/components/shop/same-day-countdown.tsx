'use client';
import {createContext,useContext,useSyncExternalStore,type ReactNode} from 'react';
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


/** The same-day order cut-off for the whole shop ("18:00"), or null when there are no windows or orders are paused. */
const DeadlineContext = createContext<string | null>(null);
export function SameDayDeadlineProvider({deadline, children}: {deadline: string | null; children: ReactNode}) {
  return <DeadlineContext.Provider value={deadline}>{children}</DeadlineContext.Provider>;
}

/** The same label on a product card's arched photo (and, `large`, on the product page's photo), one line, reading the cut-off from the layout. */
export function CardDeliveryBadge({large = false}: {large?: boolean}) {
  const deadline = useContext(DeadlineContext), t = useTranslations('ProductDelivery'), now = useSyncExternalStore(subscribeSecond, istanbulSeconds, () => null);
  if (!deadline || now === null) return null;
  const [h, m] = deadline.split(':').map(Number), today = now < h * 3600 + m * 60;
  return <p className="card-delivery-badge" data-size={large ? 'large' : undefined} data-day={today ? 'today' : 'tomorrow'}><Icon name="courier"/><span>{t(today ? 'badgeToday' : 'badgeTomorrow')}</span></p>;
}
