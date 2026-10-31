import {getTranslations,setRequestLocale} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {AdminSubmit} from '@/components/admin/submit';
import {CustomerAccount} from '@/components/shop/customer-account';
import {Link} from '@/i18n/navigation';
import {register,login,logout} from './actions';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function AccountPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('Account'), query=await searchParams;
 const client=await createStoreClient(), user=client?(await client.auth.getUser()).data.user:null;
 return <main id="main" className={`container page-section ${user?'customer-account-page':'admin-login'}`}><span className="eyebrow">Trésor</span><h1>{t('title')}</h1>{!client?<p className="notice">{t('unavailable')}</p>:user?<><p>{user.email}</p><p>{t('signedIn')}</p><CustomerAccount userId={user.id} locale={locale}/><form action={logout}><button className="button">{t('logout')}</button></form></>:<><p>{t('intro')}</p><Link href="/odeme" className="text-link">{t('guestCheckout')} →</Link>{query.verified&&<p className="notice" role="status">{t('verified')}</p>}{query.sent && <p className="notice" role="status">{t('sent')}</p>}{query.error && <p className="notice" role="alert">{t('error')}</p>}<form action={login} className="admin-form"><input type="hidden" name="next" value={query.next==='checkout'?'checkout':'account'}/><h2>{t('login')}</h2><label className="field">{t('email')}<input type="email" name="email" autoComplete="username" required/></label><label className="field">{t('password')}<input type="password" name="password" autoComplete="current-password" required/></label><AdminSubmit label={t('login')} pendingLabel={t('pending')}/></form><details><summary>{t('register')}</summary><form action={register} className="admin-form"><input type="hidden" name="next" value={query.next==='checkout'?'checkout':'account'}/><label className="field">{t('email')}<input name="email" type="email" autoComplete="email" required/></label><label className="field">{t('newPassword')}<input name="password" type="password" minLength={12} autoComplete="new-password" required/></label><p className="muted">{t('passwordHint')}</p><AdminSubmit label={t('register')} pendingLabel={t('pending')}/></form></details></>}</main>;
}
