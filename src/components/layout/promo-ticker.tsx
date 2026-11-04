'use client';
import {useTranslations} from 'next-intl';

export function PromoTicker() {
  const t = useTranslations('Nav');
  return <div className="promo-ticker">
    <span className="sr-only">{t('tickerMessage')}</span>
    <div className="promo-track" aria-hidden="true">
      {[0, 1].map(group => <div className="promo-group" key={group}>
        {[0, 1, 2, 3].map(copy => <span key={copy}>{t('tickerMessage')}<span className="promo-star">✦</span></span>)}
      </div>)}
    </div>
  </div>;
}
