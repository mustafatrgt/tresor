'use client';
import {useEffect, useRef} from 'react';
import {useLocale} from 'next-intl';
import {usePathname} from '@/i18n/navigation';
import {consentAllows, useConsent} from '@/components/consent/consent-store';

/** Visitors who ask browsers not to track them (Do Not Track / Global Privacy Control) are never counted. */
function optedOut() {
  const nav = navigator as Navigator & {globalPrivacyControl?: boolean};
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

/** Sends one anonymous event to the shop's own statistics, only with analytics consent; failures are ignored on purpose. */
export function trackEvent(kind: 'view' | 'cart' | 'checkout', extra: {product?: string; referrer?: string; locale?: string} = {}) {
  if (typeof window === 'undefined' || optedOut() || !consentAllows('analytics')) return;
  const path = window.location.pathname;
  if (/^\/(en\/)?panel(\/|$)/.test(path)) return;
  const body = JSON.stringify({kind, path, locale: extra.locale ?? document.documentElement.lang, product: extra.product, referrer: extra.referrer});
  try {
    if (!navigator.sendBeacon?.('/api/t', new Blob([body], {type: 'application/json'}))) void fetch('/api/t', {method: 'POST', body, keepalive: true});
  } catch { /* statistics must never break the shop */ }
}

/** The last page counted, so a repeated effect for the same page (React runs effects twice in development) counts once. */
let lastView = {path: '', at: 0};

/**
 * Counts a page view on every page change. Product pages name their product with `data-product-id`.
 * Nothing is sent before the visitor allows analytics; allowing it later counts the page they are on.
 */
export function AnalyticsBeacon() {
  const pathname = usePathname(), locale = useLocale(), first = useRef(true), analytics = useConsent()?.analytics === true;
  useEffect(() => {
    if (!analytics) return;
    const now = Date.now();
    if (lastView.path === pathname && now - lastView.at < 2000) return;
    lastView = {path: pathname, at: now};
    // Only the first page of a visit carries the referring site, and only its host name.
    let referrer: string | undefined;
    if (first.current) {
      first.current = false;
      try { const host = new URL(document.referrer).hostname; if (host && host !== window.location.hostname) referrer = host.replace(/^www\./, ''); } catch {}
    }
    const product = document.querySelector<HTMLElement>('[data-product-id]')?.dataset.productId;
    trackEvent('view', {product, referrer, locale});
    if (/^\/odeme(\/|$)/.test(pathname)) trackEvent('checkout', {locale});
  }, [pathname, locale, analytics]);
  return null;
}
