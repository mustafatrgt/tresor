import {getTranslations,setRequestLocale} from 'next-intl/server';
import {createStoreClient} from '@/lib/supabase/server';
import {AdminSubmit} from '@/components/admin/submit';
import {CustomerAccount} from '@/components/shop/customer-account';
import {AuthShell} from '@/components/account/auth-shell';
import {AuthTabs, PasswordField} from '@/components/account/auth-tabs';
import {Icon} from '@/components/ui';
import {Link} from '@/i18n/navigation';
import {register,login} from './actions';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function AccountPage({params,searchParams}:{params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|undefined>>}) {
 const {locale}=await params;setRequestLocale(locale);const recoveryText=await getTranslations('PasswordRecovery'); const t=await getTranslations('Account'), query=await searchParams;
 const client=await createStoreClient(), user=client?(await client.auth.getUser()).data.user:null;
 if(client&&user) return <main id="main" className="container page-section account-page"><CustomerAccount userId={user.id} email={user.email??''} locale={locale}/></main>;
 const next=query.next==='checkout'?'checkout':'account';
 const notices=<>{query.passwordReset&&<p className="auth-notice" role="status">{recoveryText('saved')}</p>}{query.verified&&<p className="auth-notice" role="status">{t('verified')}</p>}{query.sent&&<p className="auth-notice" role="status">{t('sent')}</p>}{query.error&&<p className="auth-notice auth-notice-error" role="alert">{t('error')}</p>}</>;
 return <AuthShell eyebrow={t('memberEyebrow')} title={t('title')} lead={t('authLead')} footnote={t('optional')}
  perks={[{icon:'clock',text:t('perkOrders')},{icon:'pin',text:t('perkAddresses')},{icon:'gift',text:t('perkNews')}]}>
  {!client?<p className="auth-notice">{t('unavailable')}</p>:<>
   {notices}
   <AuthTabs initial={query.error==='register'?'register':'login'}
    login={<form action={login} className="auth-form"><input type="hidden" name="next" value={next}/><p className="auth-form-lead">{t('loginLead')}</p><label className="field">{t('email')}<input type="email" name="email" autoComplete="username" required/></label><PasswordField label={t('password')} name="password" autoComplete="current-password"/><Link className="auth-forgot" href={{pathname:'/sifremi-unuttum',query:{destination:'account'}}}>{recoveryText('forgot')}</Link><AdminSubmit label={t('login')} pendingLabel={t('pending')}/></form>}
    register={<form action={register} className="auth-form"><input type="hidden" name="next" value={next}/><p className="auth-form-lead">{t('registerLead')}</p><label className="field">{t('email')}<input name="email" type="email" autoComplete="email" required/></label><PasswordField label={t('newPassword')} name="password" autoComplete="new-password" minLength={12} hint={t('passwordHint')}/><AdminSubmit label={t('register')} pendingLabel={t('pending')}/></form>}/>
   <div className="auth-guest"><span>{t('or')}</span><Link href="/odeme" className="button button-outline">{t('guestCheckout')}<Icon name="arrow"/></Link></div>
  </>}
 </AuthShell>;
}
