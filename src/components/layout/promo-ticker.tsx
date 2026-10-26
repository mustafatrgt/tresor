'use client';
import {useState} from 'react';
import {useTranslations} from 'next-intl';

export function PromoTicker() {
  const t = useTranslations('Nav');
  const [paused, setPaused] = useState(false);
  return <div className="promo-ticker" data-paused={paused}>
    <span className="sr-only">{t('tickerMessage')}</span>
    <div className="promo-track" aria-hidden="true">
      {[0, 1].map(group => <div className="promo-group" key={group}>
        {[0, 1, 2, 3].map(copy => <span key={copy}>{t('tickerMessage')}<span className="promo-star">✦</span></span>)}
      </div>)}
    </div>
    <button className="promo-toggle" onClick={() => setPaused(value => !value)} aria-label={t(paused ? 'tickerPlay' : 'tickerPause')}>
      {paused ? <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 1 8 5-8 5Z" fill="currentColor"/></svg> : <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1v10M9 1v10" stroke="currentColor" strokeWidth="2"/></svg>}
    </button>
  </div>;
}
