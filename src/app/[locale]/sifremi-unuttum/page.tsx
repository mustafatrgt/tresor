import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {PasswordRecoveryForm} from '@/components/account/password-recovery-form';
import {recoveryDestination} from '@/lib/password-recovery';
export const dynamic='force-dynamic';
export const metadata={robots:{index:false,follow:false}};
export default async function ForgotPasswordPage({params,searchParams}:PageProps<'/[locale]/sifremi-unuttum'>) {
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('PasswordRecovery');
 const query=await searchParams,destination=recoveryDestination(query.destination);
 return <main id="main" className="container page-section admin-login"><span className="eyebrow">Trésor Atelier</span><h1>{t('title')}</h1><p>{t('intro')}</p>{query.error&&<p className="notice" role="alert">{t('expired')}</p>}<PasswordRecoveryForm destination={destination}/><Link className="text-link" href={destination==='account'?'/hesabim':'/panel'}>{t('back')} →</Link></main>;
}
