import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {createStoreClient} from '@/lib/supabase/server';
import {PasswordRecoveryForm} from '@/components/account/password-recovery-form';
import {recoveryDestination} from '@/lib/password-recovery';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function ResetPasswordPage({params,searchParams}:PageProps<'/[locale]/sifre-yenile'>) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('PasswordRecovery');
 const destination=recoveryDestination((await searchParams).destination),client=await createStoreClient();
 const user=client?(await client.auth.getUser()).data.user:null;
 return <main id="main" className="container page-section admin-login"><span className="eyebrow">Trésor Atelier</span><h1>{t('resetTitle')}</h1>{user?<><p>{t('resetIntro')}</p><PasswordRecoveryForm reset destination={destination}/></>:<><p className="notice" role="alert">{t('expired')}</p><Link className="button" href={{pathname:'/sifremi-unuttum',query:{destination}}}>{t('requestAgain')}</Link></>}</main>;
}
