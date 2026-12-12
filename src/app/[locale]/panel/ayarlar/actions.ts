'use server';
import {cookies} from 'next/headers';
import {getLocale, getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {PREVIEW_COOKIE} from '@/lib/maintenance';

export type SettingsState = {ok: boolean; message: string};
const texts = ['maintenance_title_tr', 'maintenance_title_en', 'maintenance_message_tr', 'maintenance_message_en', 'orders_closed_message_tr', 'orders_closed_message_en',
  'announcement_tr', 'announcement_en', 'contact_phone', 'contact_email', 'whatsapp', 'instagram', 'address'] as const;

/**
 * Lets this browser see the shop while maintenance is on. Public pages only; the database still refuses orders,
 * so the cookie is no secret and the page script may read it to show the preview bar.
 */
async function allowPreview() {
  (await cookies()).set(PREVIEW_COOKIE, '1', {httpOnly: false, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 12});
}

export async function saveSettings(_previous: SettingsState, form: FormData): Promise<SettingsState> {
  const session = await staffSession(), t = await getTranslations('Settings');
  if (!session?.owner) return {ok: false, message: t('denied')};
  const input: Record<string, string | boolean> = {maintenance: form.get('maintenance') === 'on', orders_open: form.get('orders_open') === 'on'};
  for (const key of texts) input[key] = String(form.get(key) ?? '').trim();
  const {error} = await session.client.rpc('store_settings_save', {p: input});
  if (error) return {ok: false, message: error.code === '22023' && /email/i.test(error.message) ? t('invalidEmail') : error.code === '23514' ? t('tooLong') : t('failed')};
  if (input.maintenance) await allowPreview(); else (await cookies()).delete(PREVIEW_COOKIE);
  updateTag('store-settings');
  revalidatePath('/', 'layout');
  return {ok: true, message: t('saved')};
}

export async function previewShop() {
  const session = await staffSession(), locale = await getLocale();
  if (session) await allowPreview();
  redirect({href: '/', locale});
}

export async function endPreview() {
  (await cookies()).delete(PREVIEW_COOKIE);
  redirect({href: '/', locale: await getLocale()});
}
