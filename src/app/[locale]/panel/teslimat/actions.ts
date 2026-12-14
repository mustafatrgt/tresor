'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {windowsFromForm} from '@/lib/commerce/delivery-windows';
import {MAX_PICKUP_DISCOUNT} from '@/lib/delivery';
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
