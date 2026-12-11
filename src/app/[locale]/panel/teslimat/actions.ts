'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {windowsFromForm} from '@/lib/commerce/delivery-windows';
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
