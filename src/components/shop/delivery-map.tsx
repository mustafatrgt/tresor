'use client';
import 'leaflet/dist/leaflet.css';
import {useEffect, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import type {Circle, Map as LeafletMap, Marker} from 'leaflet';
import {money} from '@/lib/catalog';
import {Icon} from '@/components/ui';
import type {LatLng} from '@/lib/delivery-fee';
import {useDelivery} from './delivery-provider';

// OpenStreetMap: free tiles and place search, no key. Both ask for light use and a visible credit (shown on the map).
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const SEARCH = 'https://nominatim.openstreetmap.org/search';
/** Where the map opens before anything is known: the middle of Adana. */
const FALLBACK: LatLng = {lat: 37.0, lng: 35.3213};
const searched = new Map<string, LatLng | null>();

/** Finds a neighbourhood once per visit, so the map opens near the customer's door. */
async function findArea(query: string, signal: AbortSignal): Promise<LatLng | null> {
 if (searched.has(query)) return searched.get(query) ?? null;
 const response = await fetch(`${SEARCH}?format=jsonv2&limit=1&countrycodes=tr&q=${encodeURIComponent(query)}`, {signal, headers: {Accept: 'application/json'}});
 const data: unknown = response.ok ? await response.json() : null;
 const first = Array.isArray(data) ? data[0] : null;
 const point = first && typeof first.lat === 'string' && typeof first.lon === 'string' ? {lat: Number(first.lat), lng: Number(first.lon)} : null;
 const found = point && Number.isFinite(point.lat) && Number.isFinite(point.lng) ? point : null;
 searched.set(query, found);
 return found;
}

/**
 * The customer marks their door on the map; the straight-line distance from the shop sets the delivery fee.
 * Shown under the street fields once a neighbourhood is chosen and the shop's location is saved in the panel.
 */
export function DeliveryMap() {
 const t = useTranslations('DeliveryMap'), locale = useLocale();
 const {pricing, location, setLocation, quote, area} = useDelivery();
 const box = useRef<HTMLDivElement>(null);
 const map = useRef<LeafletMap | null>(null), pin = useRef<Marker | null>(null), zone = useRef<Circle | null>(null);
 const leaflet = useRef<typeof import('leaflet') | null>(null);
 const place = useRef(setLocation);
 const [loaded, setLoaded] = useState(false), [locating, setLocating] = useState(false), [locateError, setLocateError] = useState(false);
 useEffect(() => {place.current = setLocation;});
 const origin = pricing.origin;
 const start = useRef(location ?? origin ?? FALLBACK);

 // Build the map once; Leaflet touches `window`, so it is loaded in the browser only.
 useEffect(() => {
  let cancelled = false;
  import('leaflet').then(L => {
   if (cancelled || !box.current || map.current) return;
   leaflet.current = L;
   const instance = L.map(box.current, {zoomControl: true, scrollWheelZoom: false}).setView([start.current.lat, start.current.lng], location ? 16 : 13);
   L.tileLayer(TILES, {maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(instance);
   if (origin) {
    zone.current = L.circle([origin.lat, origin.lng], {radius: pricing.freeKm * 1000, className: 'delivery-map-zone', interactive: false}).addTo(instance);
    L.marker([origin.lat, origin.lng], {icon: L.divIcon({className: 'delivery-map-store', html: '<span></span>', iconSize: [18, 18]}), keyboard: false, interactive: false}).addTo(instance);
   }
   instance.on('click', event => place.current({lat: event.latlng.lat, lng: event.latlng.lng}));
   map.current = instance;
   setLoaded(true);
  });
  return () => {cancelled = true; map.current?.remove(); map.current = null; pin.current = null; zone.current = null;};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; the pin and the view follow in the effects below.
 }, []);

 // The pin follows the stored location, whether it came from a tap, a drag or the phone's position.
 useEffect(() => {
  const L = leaflet.current, instance = map.current;
  if (!L || !instance) return;
  if (!location) {pin.current?.remove(); pin.current = null; return;}
  if (!pin.current) {
   pin.current = L.marker([location.lat, location.lng], {draggable: true, title: t('pinLabel'), alt: t('pinLabel'), icon: L.divIcon({className: 'delivery-map-pin', html: '<span></span>', iconSize: [30, 40], iconAnchor: [15, 38]})}).addTo(instance);
   pin.current.on('dragend', () => {const point = pin.current?.getLatLng(); if (point) place.current({lat: point.lat, lng: point.lng});});
  } else pin.current.setLatLng([location.lat, location.lng]);
 }, [location, loaded, t]);

 // With no pin yet, open the map on the chosen neighbourhood so the customer only has to tap their street.
 const query = area ? `${area.neighborhood}, ${area.district}, ${area.city}` : '';
 useEffect(() => {
  if (!loaded || location || !query) return;
  const controller = new AbortController();
  findArea(query, controller.signal).then(point => {if (point) map.current?.setView([point.lat, point.lng], 15);}).catch(() => {});
  return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the neighbourhood changes, not after every pin move.
 }, [loaded, query]);

 function locateMe() {
  if (!navigator.geolocation) {setLocateError(true); return;}
  setLocating(true); setLocateError(false);
  navigator.geolocation.getCurrentPosition(position => {
   const point = {lat: position.coords.latitude, lng: position.coords.longitude};
   setLocating(false); place.current(point); map.current?.setView([point.lat, point.lng], 17);
  }, () => {setLocating(false); setLocateError(true);}, {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000});
 }
 function pinAtCentre() {const centre = map.current?.getCenter(); if (centre) place.current({lat: centre.lat, lng: centre.lng});}

 const km = (value: number) => new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {maximumFractionDigits: 1}).format(value);
 const status = quote.status === 'ok'
  ? (quote.fee > 0 ? t('fee', {km: km(quote.km), fee: money(quote.fee, locale)}) : t('free', {km: km(quote.km)}))
  : quote.status === 'tooFar' ? t('tooFar', {km: km(quote.km), max: km(pricing.maxKm ?? 0)}) : t('missing');

 return <div className="delivery-map">
  <div className="delivery-map-head"><strong>{t('title')}</strong><small>{t('hint', {km: km(pricing.freeKm), fee: money(pricing.perKmCents, locale)})}</small></div>
  <div ref={box} className="delivery-map-canvas" role="application" aria-label={t('mapLabel')}/>
  <div className="delivery-map-actions">
   <button type="button" className="text-link" onClick={locateMe} disabled={locating}><Icon name="pin"/>{locating ? t('locating') : t('useMyLocation')}</button>
   <button type="button" className="text-link" onClick={pinAtCentre} disabled={!loaded}>{t('pinCentre')}</button>
  </div>
  {locateError && <p className="form-error" role="alert">{t('locateError')}</p>}
  <p className="delivery-map-status" role="status" data-state={quote.status === 'ok' ? (quote.fee > 0 ? 'fee' : 'free') : quote.status}>{status}</p>
 </div>;
}
