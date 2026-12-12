import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {pageMetadata} from '@/lib/seo';
import {fillLegal,legalHref,legalPages,legalUpdated} from '@/lib/legal-pages';
import {loadLegalValues} from '@/components/legal/legal-values';
import {CookiePreferencesButton} from '@/components/consent/cookie-consent';
export async function generateMetadata({params}:PageProps<'/[locale]/gizlilik'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'Legal'});return pageMetadata(locale,'/gizlilik',t('title'),t('intro'),undefined,true);}
export default async function LegalHub({params}:PageProps<'/[locale]/gizlilik'>){
 const {locale}=await params;setRequestLocale(locale);const [t,values]=await Promise.all([getTranslations('Legal'),loadLegalValues(locale)]);
 return <main id="main" className="container page-section legal-page">
  <div className="page-intro"><span className="eyebrow">{t('eyebrow')}</span><h1>{t('title')}</h1><p>{t('intro')}</p></div>
  <div className="legal-meta legal-hub-meta"><p>{t('updated')}: <time dateTime={legalUpdated}>{values.updated}</time></p><div className="legal-tools"><CookiePreferencesButton className="legal-tool"/></div></div>
  <p className="legal-draft" role="note">{t('draft')}</p>
  <ol className="legal-cards">{legalPages.map((page,index)=><li key={page.key}><Link href={legalHref(page,locale)}>
   <span className="legal-num" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
   <h2>{t(`pages.${page.key}.title`)}</h2>
   <p>{fillLegal(t.raw(`pages.${page.key}.intro`) as string,values)}</p>
   <span className="legal-card-more">{t('read')} <span aria-hidden="true">→</span></span>
  </Link></li>)}</ol>
 </main>;
}
