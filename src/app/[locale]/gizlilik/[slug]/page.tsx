import {notFound} from 'next/navigation';
import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link,redirect} from '@/i18n/navigation';
import {pageMetadata} from '@/lib/seo';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {legalPages,legalSources,legalHref,findLegalPage,fillLegal,legalUpdated,readSections,seller,type LegalKey} from '@/lib/legal-pages';
import {LegalBlocks,LegalText} from '@/components/legal/legal-text';
import {loadLegalValues} from '@/components/legal/legal-values';
import {PrintButton} from '@/components/legal/print-button';
import {CookiePreferencesButton} from '@/components/consent/cookie-consent';

export function generateStaticParams({params}:{params:{locale:string}}){return legalPages.map(page=>({slug:params.locale==='en'?page.slugEn:page.slug}));}

export async function generateMetadata({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;const page=findLegalPage(slug);if(!page) notFound();
 const [t,values]=await Promise.all([getTranslations({locale,namespace:'Legal'}),loadLegalValues(locale)]);
 return pageMetadata(locale,code=>legalHref(page,code),t(`pages.${page.key}.title`),fillLegal(t.raw(`pages.${page.key}.intro`) as string,values),undefined,true);
}

/** Pages that open with the seller's (or data controller's) registry details. */
const withSeller:Partial<Record<LegalKey,'sellerTitle'|'controllerTitle'>>={preinfo:'sellerTitle',sales:'sellerTitle',kvkk:'controllerTitle'};

export default async function LegalPage({params}:PageProps<'/[locale]/gizlilik/[slug]'>){
 const {locale,slug}=await params;setRequestLocale(locale);const page=findLegalPage(slug);if(!page) notFound();
 // A link in the other language's address (or a language switch) lands on this language's own address.
 if(legalHref(page,locale).params.slug!==slug) redirect({href:legalHref(page,locale),locale});
 const [t,n,values]=await Promise.all([getTranslations('Legal'),getTranslations('Nav'),loadLegalValues(locale)]);
 const sections=readSections(t.raw(`pages.${page.key}.sections`));
 const title=t(`pages.${page.key}.title`),sellerHeading=withSeller[page.key];
 const rows=page.key==='cookies'?t.raw('cookieTable.rows') as {name:string;category:string;purpose:string;duration:string}[]:[];
 const sellerRows:[string,string][]=sellerHeading?[[t('fields.name'),seller.name],[t('fields.brand'),seller.brand],[t('fields.type'),t('fields.typeValue')],[t('fields.address'),seller.address],[t('fields.shop'),values.pickup],[t('fields.tax'),`${seller.taxOffice} / ${seller.taxNumber}`],[t('fields.phone'),values.phone],[t('fields.email'),values.email],[t('fields.kep'),values.kep],...(seller.mersis?[[t('fields.mersis'),seller.mersis] as [string,string]]:[])]:[];

 return <main id="main" className="container page-section legal-page">
  <Breadcrumbs label={n('breadcrumb')} items={[{label:n('home'),href:'/'},{label:t('title'),href:'/gizlilik'},{label:title}]}/>
  <div className="legal-layout">
   <aside className="legal-aside">
    <nav aria-label={t('allPages')}>
     <p className="legal-aside-title">{t('allPages')}</p>
     <ol>{legalPages.map(item=><li key={item.key}><Link href={legalHref(item,locale)} aria-current={page.key===item.key?'page':undefined}>{t(`pages.${item.key}.title`)}</Link></li>)}</ol>
    </nav>
   </aside>
   <article className="legal-article" aria-labelledby="legal-title">
    <header className="legal-head">
     <span className="eyebrow">{t('eyebrow')}</span>
     <h1 id="legal-title">{title}</h1>
     <p className="legal-lede"><LegalText text={t.raw(`pages.${page.key}.intro`) as string} values={values}/></p>
     <div className="legal-meta">
      <p>{t('updated')}: <time dateTime={legalUpdated}>{values.updated}</time></p>
      <div className="legal-tools"><PrintButton label={t('print')}/>{page.key==='cookies'&&<CookiePreferencesButton className="legal-tool"/>}</div>
     </div>
    </header>
    <p className="legal-draft" role="note">{t('draft')}</p>
    {sections.length>1&&<nav className="legal-toc" aria-labelledby="legal-toc-title">
     <h2 id="legal-toc-title">{t('contents')}</h2>
     <ol>{sections.map(section=><li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol>
    </nav>}
    {sellerHeading&&<section className="legal-seller" aria-labelledby="legal-seller-title">
     <h2 id="legal-seller-title">{t(sellerHeading)}</h2>
     <dl>{sellerRows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value.startsWith('[')?<mark className="legal-placeholder">{value}</mark>:value}</dd></div>)}</dl>
    </section>}
    <div className="legal-body">
     {sections.map((section,index)=><section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}><span className="legal-num" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>{section.title}</h2>
      <LegalBlocks blocks={section.blocks} values={values}/>
      {section.id==='liste'&&rows.length>0&&<div className="legal-table" role="region" aria-labelledby="cookie-table-caption" tabIndex={0}>
       <table>
        <caption id="cookie-table-caption">{t('cookieTable.caption')}</caption>
        <thead><tr><th scope="col">{t('cookieTable.name')}</th><th scope="col">{t('cookieTable.category')}</th><th scope="col">{t('cookieTable.purpose')}</th><th scope="col">{t('cookieTable.duration')}</th></tr></thead>
        <tbody>{rows.map(row=><tr key={row.name}><th scope="row"><code>{row.name}</code></th><td>{row.category}</td><td>{row.purpose}</td><td>{row.duration}</td></tr>)}</tbody>
       </table>
      </div>}
      {section.id==='yonetim'&&page.key==='cookies'&&<p><CookiePreferencesButton className="button button-outline"/></p>}
      <a href="#main" className="legal-top">{t('backToTop')} ↑</a>
     </section>)}
    </div>
    <footer className="legal-sources">
     <h2>{t('sources')}</h2>
     <ul>
      {(page.key==='kvkk'||page.key==='privacy'||page.key==='cookies')&&<><li><a href={legalSources.kvkk} target="_blank" rel="noreferrer">{t('kvkkSource')} ↗</a></li><li><a href={legalSources.rights} target="_blank" rel="noreferrer">{t('rightsSource')} ↗</a></li></>}
      {(page.key==='preinfo'||page.key==='sales'||page.key==='delivery')&&<><li><a href={legalSources.sales} target="_blank" rel="noreferrer">{t('salesSource')} ↗</a></li><li><a href={legalSources.complaint} target="_blank" rel="noreferrer">{t('complaintSource')} ↗</a></li></>}
      <li><Link href={{pathname:'/yardim',hash:'iletisim'}}>{t('contact')}</Link></li>
     </ul>
    </footer>
   </article>
  </div>
 </main>;
}
