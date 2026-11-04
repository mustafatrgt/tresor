import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {pageMetadata} from '@/lib/seo';
import {legalPages,legalSources} from '@/lib/legal-pages';
export function generateStaticParams(){return legalPages.map(page=>({slug:page.slug}));}
export async function generateMetadata({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;const page=legalPages.find(item=>item.slug===slug);if(!page) notFound();const t=await getTranslations({locale,namespace:'Legal'});return pageMetadata(locale,`/gizlilik/${slug}`,t(`pages.${page.key}.title`),t(`pages.${page.key}.intro`),undefined,true);
}
export default async function LegalPage({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;setRequestLocale(locale);const page=legalPages.find(item=>item.slug===slug);if(!page) notFound();const t=await getTranslations('Legal');
 const sections=t.raw(`pages.${page.key}.sections`) as {title:string;text:string}[];
 return <main id="main" className="container page-section"><nav className="breadcrumbs" aria-label={t('title')}><Link href="/gizlilik">{t('title')}</Link><span aria-hidden="true">/</span><span aria-current="page">{t(`pages.${page.key}.title`)}</span></nav><div className="legal-layout"><aside><nav aria-label={t('title')}>{legalPages.map(item=><Link href={`/gizlilik/${item.slug}`} key={item.slug} aria-current={slug===item.slug?'page':undefined}>{t(`pages.${item.key}.title`)}</Link>)}</nav></aside><article className="legal-article"><span className="eyebrow">TRÉSOR</span><h1>{t(`pages.${page.key}.title`)}</h1><p>{t(`pages.${page.key}.intro`)}</p><p className="legal-draft">{t('draft')}</p>{sections.map((section,i)=><section key={i}><h2>{section.title}</h2><p>{section.text}</p></section>)}<div className="legal-sources"><h2>{t('sources')}</h2>{(page.key==='kvkk'||page.key==='privacy')?<><a href={legalSources.kvkk} target="_blank" rel="noreferrer">{t('kvkkSource')}</a><a href={legalSources.rights} target="_blank" rel="noreferrer">{t('rightsSource')}</a></>:page.key==='sales'||page.key==='delivery'?<a href={legalSources.sales} target="_blank" rel="noreferrer">{t('salesSource')}</a>:null}<Link href="/yardim#iletisim">{t('contact')}</Link></div></article></div></main>;
}
