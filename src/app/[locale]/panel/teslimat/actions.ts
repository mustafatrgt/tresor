'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {windowsFromForm} from '@/lib/commerce/delivery-windows';
import {MAX_PICKUP_DISCOUNT} from '@/lib/delivery';
import {MAX_PER_KM_CENTS, parseLatLng} from '@/lib/delivery-fee';
import type {SettingsState} from '../ayarlar/actions';

/** Saves the daily delivery windows and the same-day cut-off. The database repeats every check. */
export async function saveDeliveryHours(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const session = await staffSession(), t = await getTranslations('DeliveryHours');
  if (!session?.can('delivery.manage')) return {ok: false, message: t('denied')};
  const parsed = windowsFromForm(form);
  if ('error' in parsed) return {ok: false, message: t(`invalid.${parsed.error}`)};
  const {error} = await session.client.rpc('store_delivery_hours_save', {p_windows: parsed.windows, p_cutoff: parsed.cutoff});
  if (error) return {ok: false, message: t(error.code === '42883' || error.code === 'PGRST202' ? 'pending' : 'failed')};
  updateTag('store-settings');
  revalidatePath('/[locale]/odeme', 'page');
  revalidatePath('/[locale]/panel/teslimat', 'page');
  return {ok: true, message: t('saved')};
}

/** Saves the pickup discount, typed in whole lira. The database repeats the range check. */
export async function savePickupDiscount(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const session = await staffSession(), t = await getTranslations('PickupDiscount');
  if (!session?.can('delivery.manage')) return {ok: false, message: t('denied')};
  const raw = String(form.get('amount') ?? '').trim();
  const lira = /^\d{1,4}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(lira) || lira * 100 > MAX_PICKUP_DISCOUNT) return {ok: false, message: t('invalid')};
  const {error} = await session.client.rpc('store_pickup_discount_save', {p_cents: lira * 100});
  if (error) return {ok: false, message: t(error.code === '42883' || error.code === 'PGRST202' ? 'pending' : error.code === '22023' ? 'invalid' : 'failed')};
  // Every page shows the amount (bag, checkout, product questions, help), so the whole layout is refreshed.
  updateTag('store-settings');
  revalidatePath('/[locale]', 'layout');
  return {ok: true, message: t('saved')};
}

/** Saves the shop's location and the distance fee. An empty location turns the fee off. The database repeats every check. */
export async function saveDeliveryPricing(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const session = await staffSession(), t = await getTranslations('DeliveryPricing');
  if (!session?.can('delivery.manage')) return {ok: false, message: t('denied')};
  const text = (key: string) => String(form.get(key) ?? '').trim();
  const decimal = (key: string) => {const raw = text(key).replace(',', '.'); return /^\d{1,3}(\.\d{1,2})?$/.test(raw) ? Number(raw) : NaN;};
  const origin = text('location') ? parseLatLng(text('location')) : null;
  if (text('location') && !origin) return {ok: false, message: t('invalidLocation')};
  const freeKm = decimal('freeKm'), maxKm = text('maxKm') ? decimal('maxKm') : null, lira = /^\d{1,4}$/.test(text('perKm')) ? Number(text('perKm')) : NaN;
  if (!Number.isFinite(freeKm) || freeKm > 200 || !Number.isInteger(lira) || lira * 100 > MAX_PER_KM_CENTS
    || (maxKm !== null && (!Number.isFinite(maxKm) || maxKm < 0.5 || maxKm > 200 || maxKm < freeKm))) return {ok: false, message: t('invalid')};
  const {error} = await session.client.rpc('store_delivery_pricing_save', {p_lat: origin?.lat ?? null, p_lng: origin?.lng ?? null, p_free_km: freeKm, p_per_km_cents: lira * 100, p_max_km: maxKm});
  if (error) return {ok: false, message: t(error.code === '42883' || error.code === 'PGRST202' ? 'pending' : error.code === '22023' ? 'invalid' : 'failed')};
  // The bag, checkout, help page and footer all read it.
  updateTag('store-settings');
  revalidatePath('/[locale]', 'layout');
  return {ok: true, message: t('saved')};
}
