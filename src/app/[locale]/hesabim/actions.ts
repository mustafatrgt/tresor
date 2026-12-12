'use server';
import {getLocale,getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {redirect} from '@/i18n/navigation';
import {revalidatePath} from 'next/cache';
import {validStreet} from '@/lib/delivery';
export async function register(form:FormData) {
 const client=await createStoreClient(), locale=await getLocale(), t=await getTranslations('Account');
 if(!client) throw new Error(t('unavailable'));
 const email=String(form.get('email')??'').trim(),password=String(form.get('password')??'');
 if(!email || password.length<12) redirect({href:{pathname:'/hesabim',query:{error:'register'}},locale});
 const next=form.get('next')==='checkout'?'checkout':'account';
 const site=(process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000').replace(/\/$/,'');
 const callback=`${site}${locale==='en'?'/en':''}/auth/callback?next=${next}`;
 const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:callback}});
 if(error) redirect({href:{pathname:'/hesabim',query:next==='checkout'?{error:'register',next:'checkout'}:{error:'register'}},locale});
 redirect({href:{pathname:'/hesabim',query:next==='checkout'?{sent:'1',next:'checkout'}:{sent:'1'}},locale});
}
export async function login(form:FormData) {
 const client=await createStoreClient(),locale=await getLocale(),t=await getTranslations('Account');
 if(!client) throw new Error(t('unavailable'));
 const {error}=await client.auth.signInWithPassword({email:String(form.get('email')??'').trim(),password:String(form.get('password')??'')});
 if(error) redirect({href:{pathname:'/hesabim',query:form.get('next')==='checkout'?{error:'login',next:'checkout'}:{error:'login'}},locale});
 redirect({href:form.get('next')==='checkout'?'/odeme':'/hesabim',locale});
}
export async function logout() {
 const client=await createStoreClient();await client?.auth.signOut();redirect({href:'/hesabim',locale:await getLocale()});
}

export type AccountState = {ok: boolean; message: string};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Same phone rule as checkout and the database: 10–15 digits, common separators allowed. */
const validPhone = (phone: string) => /^[+0-9 ().-]{10,24}$/.test(phone) && phone.replace(/\D/g, '').length >= 10 && phone.replace(/\D/g, '').length <= 15;
async function signedIn() {
 const client = await createStoreClient(), t = await getTranslations('Account');
 const user = client ? (await client.auth.getUser()).data.user : null;
 return {client, user, t};
}
const refreshAccount = () => revalidatePath('/[locale]/hesabim', 'page');

export async function saveProfile(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const name = String(form.get('fullName') ?? '').trim(), phone = String(form.get('phone') ?? '').trim(), language = String(form.get('language') ?? 'tr');
 if (name.length > 120 || (phone && !validPhone(phone)) || !['tr', 'en'].includes(language)) return {ok: false, message: t('profileInvalid')};
 const {error} = await client.rpc('store_profile_save', {p_full_name: name, p_phone: phone, p_locale: language, p_marketing: form.get('marketing') === 'on'});
 if (error) return {ok: false, message: t('saveFailed')};
 refreshAccount();
 revalidatePath('/[locale]/panel', 'layout');
 return {ok: true, message: t('profileSaved')};
}

export async function changeEmail(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn(), locale = await getLocale();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const email = String(form.get('email') ?? '').trim().toLowerCase();
 if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return {ok: false, message: t('emailInvalid')};
 if (email === user.email?.toLowerCase()) return {ok: false, message: t('emailSame')};
 const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
 const {error} = await client.auth.updateUser({email}, {emailRedirectTo: `${site}${locale === 'en' ? '/en' : ''}/auth/callback?next=account`});
 if (error) return {ok: false, message: t('saveFailed')};
 return {ok: true, message: t('emailSent')};
}

export async function changePassword(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user?.email) return {ok: false, message: t('signedOut')};
 const current = String(form.get('current') ?? ''), password = String(form.get('password') ?? ''), repeat = String(form.get('repeat') ?? '');
 if (password.length < 12 || password.length > 72) return {ok: false, message: t('passwordHint')};
 if (password !== repeat) return {ok: false, message: t('passwordMismatch')};
 // Confirm the current password first, so an unattended signed-in browser cannot change it.
 const check = await client.auth.signInWithPassword({email: user.email, password: current});
 if (check.error) return {ok: false, message: t('passwordWrong')};
 const {error} = await client.auth.updateUser({password});
 if (error) return {ok: false, message: error.code === 'same_password' ? t('passwordSame') : t('saveFailed')};
 return {ok: true, message: t('passwordSaved')};
}

export async function saveAddress(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const id = String(form.get('id') ?? ''), field = (key: string) => String(form.get(key) ?? '').trim();
 const address = {label: field('label').slice(0, 60) || t('addressDefaultLabel'), recipient: field('recipient'), phone: field('phone'), street: field('street'),
  building_no: field('buildingNo') || null, floor: field('floor') || null, apartment_no: field('apartmentNo') || null};
 if (!uuid.test(id) || !address.recipient || address.recipient.length > 100 || !validPhone(address.phone) || !validStreet(address.street)
  || (address.building_no?.length ?? 0) > 32 || (address.floor?.length ?? 0) > 16 || (address.apartment_no?.length ?? 0) > 16) return {ok: false, message: t('addressInvalid')};
 const {error, count} = await client.from('store_addresses').update(address, {count: 'exact'}).eq('id', id).eq('user_id', user.id);
 if (error || !count) return {ok: false, message: t('saveFailed')};
 refreshAccount();
 return {ok: true, message: t('addressSaved')};
}

export async function deleteAddress(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const id = String(form.get('id') ?? '');
 if (!uuid.test(id)) return {ok: false, message: t('saveFailed')};
 const {error} = await client.from('store_addresses').delete().eq('id', id).eq('user_id', user.id);
 if (error) return {ok: false, message: t('saveFailed')};
 refreshAccount();
 return {ok: true, message: t('addressDeleted')};
}

const avatarTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif'];
/** Square 320px WebP profile photo in the person's own folder. The previous photo is deleted once the new one is saved. */
export async function saveAvatar(_previous: AccountState, form: FormData): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const file = form.get('avatar');
 if (!(file instanceof File) || !file.size) return {ok: false, message: t('avatarMissing')};
 if (file.size > 8 * 1024 * 1024 || (file.type && !avatarTypes.includes(file.type))) return {ok: false, message: t('avatarInvalid')};
 let data: Buffer;
 try {
  const sharp = (await import('sharp')).default;
  data = await sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 40_000_000}).rotate().resize(320, 320, {fit: 'cover', position: 'attention'}).webp({quality: 82}).toBuffer();
 } catch {return {ok: false, message: t('avatarInvalid')};}
 const path = `${user.id}/${crypto.randomUUID()}.webp`;
 const upload = await client.storage.from('avatars').upload(path, data, {contentType: 'image/webp', cacheControl: '31536000', upsert: false});
 if (upload.error) return {ok: false, message: t('avatarFailed')};
 const {data: old, error} = await client.rpc('store_profile_avatar_save', {p_path: path});
 if (error) {await client.storage.from('avatars').remove([path]); return {ok: false, message: t('avatarFailed')};}
 if (old) await client.storage.from('avatars').remove([old]);
 refreshAccount();
 revalidatePath('/[locale]/panel', 'layout');
 return {ok: true, message: t('avatarSaved')};
}

export async function removeAvatar(): Promise<AccountState> {
 const {client, user, t} = await signedIn();
 if (!client || !user) return {ok: false, message: t('signedOut')};
 const {data: old, error} = await client.rpc('store_profile_avatar_save', {p_path: null});
 if (error) return {ok: false, message: t('avatarFailed')};
 if (old) await client.storage.from('avatars').remove([old]);
 refreshAccount();
 revalidatePath('/[locale]/panel', 'layout');
 return {ok: true, message: t('avatarRemoved')};
}
