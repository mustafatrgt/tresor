'use server';
import {getLocale, getTranslations} from 'next-intl/server';
import {revalidatePath} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {createStoreClient, staffMfa} from '@/lib/supabase/server';

export type MfaEnrollment = {factorId: string; qr: string; secret: string} | {error: string};
export type MfaState = {error: string};

/** Creates the authenticator app entry for a staff member who has none yet. Unfinished earlier attempts are removed first. */
export async function startMfaEnrollment(): Promise<MfaEnrollment> {
 const t = await getTranslations('AdminMfa'), client = await createStoreClient(), pending = await staffMfa();
 if (!client || pending?.step !== 'enroll') return {error: t('failed')};
 const {data: list} = await client.auth.mfa.listFactors();
 for (const factor of list?.all ?? []) if (factor.status !== 'verified') await client.auth.mfa.unenroll({factorId: factor.id});
 const {data, error} = await client.auth.mfa.enroll({factorType: 'totp', friendlyName: 'Tresor panel', issuer: 'Tresor'});
 if (error || !data || data.type !== 'totp') return {error: t('failed')};
 return {factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret};
}

/** Checks the 6-digit code. Success raises the session to the second sign-in level (aal2) and opens the panel. */
export async function verifyMfa(_previous: MfaState, form: FormData): Promise<MfaState> {
 const t = await getTranslations('AdminMfa'), locale = await getLocale(), client = await createStoreClient(), pending = await staffMfa();
 if (!client || !pending) return {error: t('failed')};
 const code = String(form.get('code') ?? '').replace(/\s/g, '');
 if (!/^\d{6}$/.test(code)) return {error: t('codeInvalid')};
 // An enrolled member always answers for their own verified factor; during set-up Supabase only accepts the caller's factor.
 const factorId = pending.step === 'verify' ? pending.factorId : String(form.get('factorId') ?? '');
 if (!factorId) return {error: t('failed')};
 const {error} = await client.auth.mfa.challengeAndVerify({factorId, code});
 if (error) return {error: t(error.status === 429 ? 'rateLimit' : 'codeWrong')};
 revalidatePath('/[locale]/panel', 'layout');
 return redirect({href: '/panel', locale});
}
