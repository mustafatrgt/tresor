'use server';
import {getLocale,getTranslations} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {redirect} from '@/i18n/navigation';
export async function register(form:FormData) {
 const client=await createStoreClient(), locale=await getLocale(), t=await getTranslations('Account');
 if(!client) throw new Error(t('unavailable'));
 const email=String(form.get('email')??'').trim(),password=String(form.get('password')??'');
 if(!email || password.length<12) redirect({href:'/hesabim?error=register',locale});
 const next=form.get('next')==='checkout'?'checkout':'account';
 const site=(process.env.NEXT_PUBLIC_SITE_URL||'http://localhost:3000').replace(/\/$/,'');
 const callback=`${site}${locale==='en'?'/en':''}/auth/callback?next=${next}`;
 const {error}=await client.auth.signUp({email,password,options:{emailRedirectTo:callback}});
 if(error) redirect({href:next==='checkout'?'/hesabim?error=register&next=checkout':'/hesabim?error=register',locale});
 redirect({href:`/hesabim?sent=1${next==='checkout'?'&next=checkout':''}`,locale});
}
export async function login(form:FormData) {
 const client=await createStoreClient(),locale=await getLocale(),t=await getTranslations('Account');
 if(!client) throw new Error(t('unavailable'));
 const {error}=await client.auth.signInWithPassword({email:String(form.get('email')??'').trim(),password:String(form.get('password')??'')});
 if(error) redirect({href:form.get('next')==='checkout'?'/hesabim?error=login&next=checkout':'/hesabim?error=login',locale});
 redirect({href:form.get('next')==='checkout'?'/odeme':'/hesabim',locale});
}
export async function logout() {
 const client=await createStoreClient();await client?.auth.signOut();redirect({href:'/hesabim',locale:await getLocale()});
}
