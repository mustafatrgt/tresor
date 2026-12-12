'use server';
import {getLocale,getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {redirect} from '@/i18n/navigation';
import {validNewPassword} from '@/lib/password-recovery';
export async function saveRecoveredPassword(_previous:{message:string;ok:boolean},form:FormData):Promise<{message:string;ok:boolean}> {
 const t=await getTranslations('PasswordRecovery'),locale=await getLocale();
 const password=String(form.get('password')??''),confirmation=String(form.get('confirmation')??'');
 if(!validNewPassword(password,confirmation))return {message:t('passwordInvalid'),ok:false};
 const client=await createStoreClient();
 if(!client)return {message:t('expired'),ok:false};
 const {data:{user}}=await client.auth.getUser();
 if(!user)return {message:t('expired'),ok:false};
 const {error}=await client.auth.updateUser({password});
 if(error)return {message:t('saveError'),ok:false};
 const {data:staff}=await client.from('store_staff').select('role').eq('user_id',user.id).eq('active',true).maybeSingle();
 // Password recovery must end with a fresh sign-in using the new password.
 await client.auth.signOut({scope:'local'});
 return redirect({href:{pathname:staff?'/panel':'/hesabim',query:{passwordReset:'1'}},locale});
}
