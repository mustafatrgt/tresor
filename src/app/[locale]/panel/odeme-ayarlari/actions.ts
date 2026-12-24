'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {cleanIban, validIban, validVatRate} from '@/lib/commerce/payment';
import type {SettingsState} from '../ayarlar/actions';

const notes = ['transfer_note_tr', 'transfer_note_en', 'cod_note_tr', 'cod_note_en'] as const;

/** Saves the payment methods and the store VAT rate. Owners only; the database repeats every check. */
export async function savePayments(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const session = await staffSession(), t = await getTranslations('Payments');
  if (!session?.owner) return {ok: false, message: t('denied')};
  const vat = Number(form.get('vat_rate')), hours = Number(form.get('transfer_hours'));
  if (!validVatRate(vat)) return {ok: false, message: t('vatInvalid')};
  if (!Number.isInteger(hours) || hours < 1 || hours > 168) return {ok: false, message: t('hoursInvalid')};
  const banks = form.getAll('bank').map(value => String(value).trim()), holders = form.getAll('holder').map(value => String(value).trim()), ibans = form.getAll('iban').map(value => cleanIban(String(value)));
  // Rows left completely empty are ignored; a half-filled row is a mistake worth pointing out.
  const accounts = banks.map((bank, i) => ({bank, holder: holders[i] ?? '', iban: ibans[i] ?? ''})).filter(row => row.bank || row.holder || row.iban);
  if (accounts.length > 5) return {ok: false, message: t('tooManyAccounts')};
  if (accounts.some(row => row.bank.length < 2 || row.bank.length > 60 || row.holder.length < 2 || row.holder.length > 100)) return {ok: false, message: t('accountIncomplete')};
  if (accounts.some(row => !validIban(row.iban))) return {ok: false, message: t('ibanInvalid')};
  const transfer = form.get('transfer_enabled') === 'on';
  if (transfer && !accounts.length) return {ok: false, message: t('accountRequired')};
  const mode = form.get('sales_mode');
  if (mode !== 'test' && mode !== 'live') return {ok:false, message:t('failed')};
  const live = mode === 'live';
  if (live && !transfer && form.get('cod_enabled') !== 'on') return {ok:false, message:t('needMethod')};
  if (live && form.get('confirm_live') !== 'on') return {ok:false, message:t('confirmLive')};
  const input: Record<string, unknown> = {sales_live:live, vat_rate: vat, transfer_hours: hours, transfer_enabled: transfer, cod_enabled: form.get('cod_enabled') === 'on', transfer_accounts: accounts};
  for (const key of notes) input[key] = String(form.get(key) ?? '').trim();
  const {error} = await session.client.rpc('store_payment_settings_save', {p: input as never});
  if (error) return {ok: false, message: error.code === '23514' ? t('tooLong') : /bank/i.test(error.message) ? t('ibanInvalid') : t('failed')};
  updateTag('store-settings');
  updateTag('store-catalog');
  revalidatePath('/', 'layout');
  return {ok: true, message: t('saved')};
}
