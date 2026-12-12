import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link,redirect} from '@/i18n/navigation';
import {pageMetadata} from '@/lib/seo';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {legalPages,legalSources,legalHref,findLegalPage} from '@/lib/legal-pages';
export function generateStaticParams({params}:{params:{locale:string}}){return legalPages.map(page=>({slug:params.locale==='en'?page.slugEn:page.slug}));}
export async function generateMetadata({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;const page=findLegalPage(slug);if(!page) notFound();const t=await getTranslations({locale,namespace:'Legal'});return pageMetadata(locale,code=>legalHref(page,code),t(`pages.${page.key}.title`),t(`pages.${page.key}.intro`),undefined,true);
}
export default async function LegalPage({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;setRequestLocale(locale);const page=findLegalPage(slug);if(!page) notFound();
 // A link in the other language's address (or a language switch) lands on this language's own address.
 if(legalHref(page,locale).params.slug!==slug) redirect({href:legalHref(page,locale),locale});const t=await getTranslations('Legal');const n=await getTranslations('Nav');
 const sections=t.raw(`pages.${page.key}.sections`) as {title:string;text:string}[];
 return <main id="main" className="container page-section"><Breadcrumbs label={n('breadcrumb')} items={[{label: n('home'), href: '/'}, {label: t('title'), href: '/gizlilik'}, {label: t(`pages.${page.key}.title`)}]}/><div className="legal-layout"><aside><nav aria-label={t('title')}>{legalPages.map(item=><Link href={legalHref(item,locale)} key={item.slug} aria-current={page.key===item.key?'page':undefined}>{t(`pages.${item.key}.title`)}</Link>)}</nav></aside><article className="legal-article"><span className="eyebrow">TRÉSOR</span><h1>{t(`pages.${page.key}.title`)}</h1><p>{t(`pages.${page.key}.intro`)}</p><p className="legal-draft">{t('draft')}</p>{sections.map((section,i)=><section key={i}><h2>{section.title}</h2><p>{section.text}</p></section>)}<div className="legal-sources"><h2>{t('sources')}</h2>{(page.key==='kvkk'||page.key==='privacy')?<><a href={legalSources.kvkk} target="_blank" rel="noreferrer">{t('kvkkSource')}</a><a href={legalSources.rights} target="_blank" rel="noreferrer">{t('rightsSource')}</a></>:page.key==='sales'||page.key==='delivery'?<a href={legalSources.sales} target="_blank" rel="noreferrer">{t('salesSource')}</a>:null}<Link href={{pathname:'/yardim',hash:'iletisim'}}>{t('contact')}</Link></div></article></div></main>;
}
