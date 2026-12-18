'use client';
import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

const items = [
  {key: 'tickerCourier', icon: 'courier'},
  {key: 'tickerSameDay', icon: 'clock'},
  {key: 'tickerSecure', icon: 'shield'},
  {key: 'tickerMessage', icon: 'gift'}
] as const;

/** How long each sentence stays before the next one drops in from above. */
const HOLD_MS = 4500;

export function PromoTicker({deadline}: {deadline: string | null}) {
  const t = useTranslations('Nav');
  // The same-day line follows the delivery hours set in the panel; without windows it is left out.
  const shown = items.filter(item => item.key !== 'tickerSameDay' || deadline);
  const text = (key: (typeof items)[number]['key']) => key === 'tickerSameDay' ? t(key, {time: deadline ?? ''}) : t(key);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = shown.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = window.setInterval(() => setCurrent(i => (i + 1) % count), HOLD_MS);
    return () => window.clearInterval(timer);
  }, [paused, count]);

  const active = current % Math.max(count, 1);
  const previous = (active - 1 + count) % count;
  return <div className="promo-ticker" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
    <ul className="sr-only">{shown.map(item => <li key={item.key}>{text(item.key)}</li>)}</ul>
    {/* One sentence at a time: the new one slides down from the top while the old one leaves below. */}
    <div className="promo-rotator" aria-hidden="true">
      {shown.map((item, i) => <span key={item.key} className="promo-line" data-state={i === active ? 'active' : i === previous && count > 1 ? 'past' : undefined}>
        <Icon name={item.icon} className="promo-icon" width={16} height={16}/><span className="promo-text">{text(item.key)}</span>
      </span>)}
    </div>
  </div>;
}
