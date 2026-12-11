'use client';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

const items = [
  {key: 'tickerCourier', icon: 'courier'},
  {key: 'tickerSameDay', icon: 'clock'},
  {key: 'tickerSecure', icon: 'shield'},
  {key: 'tickerMessage', icon: 'gift'}
] as const;

export function PromoTicker({deadline}: {deadline: string | null}) {
  const t = useTranslations('Nav');
  // The same-day line follows the delivery hours set in the panel; without windows it is left out.
  const shown = items.filter(item => item.key !== 'tickerSameDay' || deadline);
  const text = (key: (typeof items)[number]['key']) => key === 'tickerSameDay' ? t(key, {time: deadline ?? ''}) : t(key);
  return <div className="promo-ticker">
    <ul className="sr-only">{shown.map(item => <li key={item.key}>{text(item.key)}</li>)}</ul>
    {/* Two identical groups so the loop is seamless; the moving copy is hidden from screen readers. */}
    <div className="promo-track" aria-hidden="true">
      {[0, 1].map(group => <div className="promo-group" key={group}>
        {shown.map(item => <span key={item.key}><Icon name={item.icon} className="promo-icon" width={16} height={16}/>{text(item.key)}<span className="promo-star">✦</span></span>)}
      </div>)}
    </div>
  </div>;
}
