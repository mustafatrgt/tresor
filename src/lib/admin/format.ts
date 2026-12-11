import {productImageUrl} from '@/lib/catalog';

const tag = (locale: string) => locale === 'tr' ? 'tr-TR' : 'en-GB';
export const formatNumber = (value: number, locale: string) => new Intl.NumberFormat(tag(locale)).format(value);
export const formatPercent = (value: number, locale: string, digits = 1) => new Intl.NumberFormat(tag(locale), {style: 'percent', maximumFractionDigits: digits}).format(value);
/** "11 Ara" for a YYYY-MM-DD day. Days are already in the store's time zone, so they are read as UTC. */
export const shortDay = (day: string, locale: string) => new Intl.DateTimeFormat(tag(locale), {day: 'numeric', month: 'short', timeZone: 'UTC'}).format(new Date(day + 'T00:00:00Z'));
export const longDay = (day: string, locale: string) => new Intl.DateTimeFormat(tag(locale), {weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC'}).format(new Date(day + 'T00:00:00Z'));
export const statImage = (row: {image: string | null; fallback_image: string | null}) => row.image ? productImageUrl(row.image) : row.fallback_image ? productImageUrl(row.fallback_image) : null;
