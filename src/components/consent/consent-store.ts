'use client';
import {useSyncExternalStore} from 'react';
import {CONSENT_COOKIE, CONSENT_MAX_AGE, allows, consentFromCookies, serializeConsent, type Consent, type ConsentCategory} from '@/lib/consent';

/** Fired on window whenever the choice changes, and to ask the notice to open its preferences. */
const CHANGE = 'tresor-consent-change';
const OPEN = 'tresor-consent-open';

let cached: {raw: string; value: Consent | null} | null = null;
function read(): Consent | null {
  const raw = document.cookie;
  if (cached?.raw !== raw) cached = {raw, value: consentFromCookies(raw)};
  return cached.value;
}
function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  return () => window.removeEventListener(CHANGE, onChange);
}

/** The stored choice right now, for code outside React (the statistics beacon). */
export function currentConsent() {
  return typeof document === 'undefined' ? null : read();
}
export function consentAllows(category: ConsentCategory) {
  return allows(currentConsent(), category);
}

/** Saves the visitor's choice for six months and tells every listener. */
export function saveConsent(consent: Consent) {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(serializeConsent(consent))}; path=/; max-age=${CONSENT_MAX_AGE}; samesite=lax${secure}`;
  window.dispatchEvent(new Event(CHANGE));
}

/** Opens the cookie preferences from anywhere (footer, cookie policy). */
export function openConsentPreferences() {
  window.dispatchEvent(new Event(OPEN));
}
export function onOpenPreferences(handler: () => void) {
  window.addEventListener(OPEN, handler);
  return () => window.removeEventListener(OPEN, handler);
}

/**
 * The choice as React state. `undefined` while rendering on the server and during hydration (nothing is known yet),
 * `null` when the visitor has not chosen.
 */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
