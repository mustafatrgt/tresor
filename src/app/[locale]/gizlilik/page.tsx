import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {pageMetadata} from '@/lib/seo';
import {legalHref,legalPages} from '@/lib/legal-pages';
export async function generateMetadata({params}:PageProps<'/[locale]/gizlilik'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'Legal'});return pageMetadata(locale,'/gizlilik',t('title'),t('intro'),undefined,true);}
export default async function PrivacyHub({params}:PageProps<'/[locale]/gizlilik'>){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('Legal');
 return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">TRÉSOR</span><h1>{t('title')}</h1><p>{t('intro')}</p></div><p className="legal-draft">{t('draft')}</p><div className="legal-cards">{legalPages.map(page=><Link key={page.slug} href={legalHref(page,locale)}><h2>{t(`pages.${page.key}.title`)}</h2><p>{t(`pages.${page.key}.intro`)}</p><span aria-hidden="true">↗</span></Link>)}</div></main>;
}
