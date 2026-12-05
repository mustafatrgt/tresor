'use client';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

const items = [
  {key: 'tickerCourier', icon: 'courier'},
  {key: 'tickerSameDay', icon: 'clock'},
  {key: 'tickerSecure', icon: 'shield'},
  {key: 'tickerMessage', icon: 'gift'}
] as const;

export function PromoTicker() {
  const t = useTranslations('Nav');
  return <div className="promo-ticker">
    <ul className="sr-only">{items.map(item => <li key={item.key}>{t(item.key)}</li>)}</ul>
    {/* Two identical groups so the loop is seamless; the moving copy is hidden from screen readers. */}
    <div className="promo-track" aria-hidden="true">
      {[0, 1].map(group => <div className="promo-group" key={group}>
        {items.map(item => <span key={item.key}><Icon name={item.icon} className="promo-icon" width={16} height={16}/>{t(item.key)}<span className="promo-star">✦</span></span>)}
      </div>)}
    </div>
  </div>;
}
