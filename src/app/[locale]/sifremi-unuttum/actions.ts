'use server';
import {getLocale,getTranslations} from 'next-intl/server';
import {headers} from 'next/headers';
import {createStoreClient} from '@/lib/supabase/server';
import {recoveryCallback} from '@/lib/password-recovery';
export async function requestPasswordReset(_previous:{message:string;ok:boolean},form:FormData) {
 const t=await getTranslations('PasswordRecovery'),locale=await getLocale();
 const email=String(form.get('email')??'').trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return {message:t('invalidEmail'),ok:false};
 const client=await createStoreClient();if(!client)return {message:t('unavailable'),ok:false};
 // The origin header is checked by Next's Server Action CSRF protection.
 const origin=process.env.NEXT_PUBLIC_SITE_URL||(await headers()).get('origin');
 if(!origin)return {message:t('unavailable'),ok:false};
 const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:recoveryCallback(origin,locale,form.get('destination'))});
 if(error)return {message:t(error.status===429?'rateLimit':'sendError'),ok:false};
 // Do not disclose whether an address belongs to an existing account.
 return {message:t('sent'),ok:true};
}
