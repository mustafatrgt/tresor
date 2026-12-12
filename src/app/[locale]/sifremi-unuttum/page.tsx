import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {PasswordRecoveryForm} from '@/components/account/password-recovery-form';
import {AuthShell} from '@/components/account/auth-shell';
import {recoveryDestination} from '@/lib/password-recovery';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function ForgotPasswordPage({params,searchParams}:PageProps<'/[locale]/sifremi-unuttum'>) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('PasswordRecovery'),account=await getTranslations('Account');
 const query=await searchParams,destination=recoveryDestination(query.destination);
 return <AuthShell eyebrow={account('memberEyebrow')} title={t('title')} lead={t('intro')} perks={[{icon:'mail',text:t('perkMail')},{icon:'lock',text:t('perkSafe')}]}>
  {query.error&&<p className="auth-notice auth-notice-error" role="alert">{t('expired')}</p>}
  <PasswordRecoveryForm destination={destination}/>
  <Link className="auth-back" href={destination==='account'?'/hesabim':'/panel'}>{t('back')}</Link>
 </AuthShell>;
}
