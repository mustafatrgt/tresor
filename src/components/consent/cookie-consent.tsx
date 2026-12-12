'use client';
import {useEffect, useEffectEvent, useId, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {acceptAll, rejectAll, type Consent} from '@/lib/consent';
import {legalHref, legalPage} from '@/lib/legal-pages';
import {onOpenPreferences, openConsentPreferences, saveConsent, useConsent} from './consent-store';

const optional = ['analytics', 'marketing'] as const;

/**
 * The cookie notice: a compact card in the corner (a thin sheet on phones). Until the visitor chooses, only strictly
 * necessary storage runs. "Reject", "Preferences" and "Accept" carry the same size and weight. The card does not block
 * the page or take focus; it sits first in the tab order so keyboard users reach it straight away. While it is shown,
 * its height is published as `--cookie-notice-h` so fixed bars at the bottom of a phone screen can move above it.
 */
export function CookieConsent() {
  const t = useTranslations('Cookies'), locale = useLocale(), consent = useConsent();
  const dialog = useRef<HTMLDialogElement>(null), notice = useRef<HTMLElement>(null), titleId = useId(), dialogTitleId = useId();
  const [draft, setDraft] = useState({analytics: false, marketing: false});
  const showNotice = consent === null;

  const openPreferences = () => {
    setDraft({analytics: consent?.analytics ?? false, marketing: consent?.marketing ?? false});
    dialog.current?.showModal();
  };
  const onOpen = useEffectEvent(openPreferences);
  useEffect(() => onOpenPreferences(() => onOpen()), []);

  useEffect(() => {
    const root = document.documentElement, card = notice.current;
    if (!showNotice || !card) return;
    const publish = () => root.style.setProperty('--cookie-notice-h', `${Math.ceil(card.getBoundingClientRect().height)}px`);
    publish(); root.dataset.cookieNotice = '';
    const observer = new ResizeObserver(publish); observer.observe(card);
    return () => { observer.disconnect(); delete root.dataset.cookieNotice; root.style.removeProperty('--cookie-notice-h'); };
  }, [showNotice]);

  const choose = (choice: Consent) => { saveConsent(choice); dialog.current?.close(); };
  const policy = legalHref(legalPage('cookies'), locale);

  return <>
    {showNotice && <section ref={notice} className="cookie-notice" aria-labelledby={titleId}>
      <div className="cookie-notice-body">
        <span className="cookie-badge" aria-hidden="true"><Icon name="cookie"/></span>
        <div>
          <h2 id={titleId}>{t('title')}</h2>
          <p>{t('text')} <Link href={policy}>{t('policy')}</Link></p>
        </div>
      </div>
      <div className="cookie-notice-actions">
        <button type="button" className="cookie-button" onClick={() => choose(rejectAll(Date.now()))}>{t('reject')}</button>
        <button type="button" className="cookie-button" aria-haspopup="dialog" onClick={openPreferences}>{t('preferences')}</button>
        <button type="button" className="cookie-button" onClick={() => choose(acceptAll(Date.now()))}>{t('accept')}</button>
      </div>
    </section>}
    <dialog ref={dialog} className="cookie-dialog" aria-labelledby={dialogTitleId} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <form method="dialog" onSubmit={event => { event.preventDefault(); choose({...draft, at: Date.now()}); }}>
        <button type="button" className="cookie-dialog-close" aria-label={t('close')} onClick={() => dialog.current?.close()}><Icon name="close"/></button>
        <header>
          <span className="cookie-badge" aria-hidden="true"><Icon name="cookie"/></span>
          <div>
            <h2 id={dialogTitleId}>{t('dialogTitle')}</h2>
            <p>{t('dialogText')} <Link href={policy}>{t('policy')}</Link></p>
          </div>
        </header>
        <ul className="cookie-categories">
          <li>
            <label className="cookie-switch">
              <span className="cookie-switch-label">{t('necessary')} <small>{t('alwaysOn')}</small></span>
              <input type="checkbox" role="switch" checked disabled aria-describedby="cookie-necessary-text"/>
              <span className="cookie-switch-track" aria-hidden="true"/>
            </label>
            <p id="cookie-necessary-text">{t('necessaryText')}</p>
          </li>
          {optional.map(category => <li key={category}>
            <label className="cookie-switch">
              <span className="cookie-switch-label">{t(category)}</span>
              <input type="checkbox" role="switch" name={category} checked={draft[category]} aria-describedby={`cookie-${category}-text`} onChange={event => { const checked = event.currentTarget.checked; setDraft(current => ({...current, [category]: checked})); }}/>
              <span className="cookie-switch-track" aria-hidden="true"/>
            </label>
            <p id={`cookie-${category}-text`}>{t(`${category}Text`)}</p>
          </li>)}
        </ul>
        <footer>
          <button type="button" className="cookie-button" onClick={() => choose(rejectAll(Date.now()))}>{t('rejectAll')}</button>
          <button type="button" className="cookie-button" onClick={() => choose(acceptAll(Date.now()))}>{t('acceptAll')}</button>
          <button type="submit" className="cookie-button cookie-button-solid">{t('save')}</button>
        </footer>
      </form>
    </dialog>
  </>;
}

/** A button that reopens the cookie preferences (footer, cookie policy). */
export function CookiePreferencesButton({className}: {className?: string}) {
  const t = useTranslations('Cookies');
  return <button type="button" className={className} aria-haspopup="dialog" onClick={openConsentPreferences}>{t('manage')}</button>;
}
