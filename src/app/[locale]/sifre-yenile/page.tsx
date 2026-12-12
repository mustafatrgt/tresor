import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {createStoreClient} from '@/lib/supabase/server';
import {PasswordRecoveryForm} from '@/components/account/password-recovery-form';
import {AuthShell} from '@/components/account/auth-shell';
import {recoveryDestination} from '@/lib/password-recovery';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function ResetPasswordPage({params,searchParams}:PageProps<'/[locale]/sifre-yenile'>) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('PasswordRecovery'),account=await getTranslations('Account');
 const destination=recoveryDestination((await searchParams).destination),client=await createStoreClient();
 const user=client?(await client.auth.getUser()).data.user:null;
 return <AuthShell eyebrow={account('memberEyebrow')} title={t('resetTitle')} lead={user?t('resetIntro'):t('expired')} perks={[{icon:'lock',text:t('perkSafe')}]}>
  {user?<PasswordRecoveryForm reset destination={destination}/>:<><p className="auth-notice auth-notice-error" role="alert">{t('expired')}</p><Link className="button" href={{pathname:'/sifremi-unuttum',query:{destination}}}>{t('requestAgain')}</Link></>}
 </AuthShell>;
}
