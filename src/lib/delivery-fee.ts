// Delivery fee by straight-line (kuş uçuşu) distance from the shop. UI-free, so the mobile app can share it.
// The database works out the same figure again when the order is placed (store_private.delivery_quote in
// supabase/migrations/20261223120000_distance_delivery_fee.sql); keep the two formulas identical.

export type LatLng = {lat: number; lng: number};
export type DistancePricing = {
 /** The shop's location; null until it is saved in the panel, and then deliveries are free with no pin asked. */
 origin: LatLng | null;
 /** Free up to this many km. */
 freeKm: number;
 /** Added for every started km past `freeKm` (kuruş). */
 perKmCents: number;
 /** No delivery past this many km; null = no limit. */
 maxKm: number | null;
};
export type DeliveryQuote = {status: 'unconfigured'} | {status: 'missing'} | {status: 'ok'; km: number; fee: number} | {status: 'tooFar'; km: number};

export const DEFAULT_FREE_KM = 7;
export const DEFAULT_PER_KM_CENTS = 10000;
export const DEFAULT_MAX_KM = 20;
export const MAX_PER_KM_CENTS = 100000;
export const defaultDistancePricing: DistancePricing = {origin: null, freeKm: DEFAULT_FREE_KM, perKmCents: DEFAULT_PER_KM_CENTS, maxKm: DEFAULT_MAX_KM};

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export const validLatLng = (point: unknown): point is LatLng => Boolean(point && typeof point === 'object'
 && finite((point as LatLng).lat) && finite((point as LatLng).lng)
 && Math.abs((point as LatLng).lat) <= 90 && Math.abs((point as LatLng).lng) <= 180);

/** Straight-line distance in km, rounded to 10 m (haversine on a 6371.0088 km sphere). */
export function distanceKm(a: LatLng, b: LatLng) {
 const rad = (deg: number) => deg * Math.PI / 180;
 const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
 return Math.round(2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h))) * 100) / 100;
}

/** What delivering to `point` costs: free within `freeKm`, then `perKmCents` for every started km. */
export function deliveryQuote(pricing: DistancePricing, point: LatLng | null): DeliveryQuote {
 if (!pricing.origin) return {status: 'unconfigured'};
 if (!validLatLng(point)) return {status: 'missing'};
 const km = distanceKm(pricing.origin, point);
 if (pricing.maxKm !== null && km > pricing.maxKm) return {status: 'tooFar', km};
 // Subtract in hundredths so 7.30 − 7 is exactly 0.30 and never 0.3000000001.
 const over = Math.max(0, Math.round(km * 100) - Math.round(pricing.freeKm * 100));
 return {status: 'ok', km, fee: Math.ceil(over / 100) * pricing.perKmCents};
}

/** The fee to add to the bag: nothing for pickup, for an unset shop location, or before a pin is placed. */
export function quoteFee(quote: DeliveryQuote, pickup: boolean) {return !pickup && quote.status === 'ok' ? quote.fee : 0;}

/** Reads the settings row into pricing; anything malformed falls back to the defaults. */
export function readDistancePricing(settings: {store_lat?: unknown; store_lng?: unknown; delivery_free_km?: unknown; delivery_per_km_cents?: unknown; delivery_max_km?: unknown}): DistancePricing {
 const num = (value: unknown) => typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
 const lat = num(settings.store_lat), lng = num(settings.store_lng), free = num(settings.delivery_free_km), per = num(settings.delivery_per_km_cents), max = num(settings.delivery_max_km);
 const origin = validLatLng({lat, lng}) ? {lat: lat as number, lng: lng as number} : null;
 const freeKm = finite(free) && free >= 0 && free <= 200 ? free : DEFAULT_FREE_KM;
 const perKmCents = finite(per) && Number.isInteger(per) && per >= 0 && per <= MAX_PER_KM_CENTS ? per : DEFAULT_PER_KM_CENTS;
 const maxKm = max === null ? null : finite(max) && max >= freeKm && max <= 200 ? max : DEFAULT_MAX_KM;
 return {origin, freeKm, perKmCents, maxKm};
}

/** "37.0012, 35.3213", or a Google Maps link with @lat,lng / q=lat,lng / !3dlat!4dlng in it. */
export function parseLatLng(text: string): LatLng | null {
 const value = text.trim();
 const patterns = [/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/, /[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i, /^(-?\d+(?:[.]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.]\d+)?)$/];
 // "37,0412; 35,3121": Turkish decimal commas with a semicolon between the two numbers.
 const turkish = value.match(/^(-?\d+,\d+)\s*;\s*(-?\d+,\d+)$/);
 if (turkish) {const point = {lat: Number(turkish[1].replace(',', '.')), lng: Number(turkish[2].replace(',', '.'))}; if (validLatLng(point)) return point;}
 for (const pattern of patterns) {
  const match = value.match(pattern);
  if (match) {const point = {lat: Number(match[1]), lng: Number(match[2])}; if (validLatLng(point)) return point;}
 }
 return null;
}
