import Image from 'next/image';
import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {permanentRedirect} from '@/i18n/navigation';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {FaqJsonLd, RichBlocks} from '@/components/shop/page-content';
import {FaqList} from '@/components/shop/faq';
import {absoluteAsset, absoluteUrl, BreadcrumbJsonLd, JsonLd, pageMetadata, siteUrl} from '@/lib/seo';
import {findGuide, guideHref, guides} from '@/lib/guides';
import {pageContent} from '@/lib/seo-content';

const localeOf = (locale: string) => (locale === 'en' ? 'en' : 'tr');
export function generateStaticParams({params: {locale}}: {params: {locale: string}}) {
  return guides.map(guide => ({slug: guide.slug[localeOf(locale)]}));
}
export async function generateMetadata({params}: PageProps<'/[locale]/rehber/[slug]'>) {
  const {locale, slug} = await params;
  const guide = findGuide(slug, locale), content = guide && await pageContent(locale, 'Guides.articles', guide.key);
  if (!guide || !content) return {title: (await getTranslations({locale, namespace: 'Error'}))('metaTitle'), robots: {index: false, follow: false}};
  const metadata = pageMetadata(locale, code => guideHref(guide, code), content.title, content.description, guide.image);
  return {...metadata, title: {absolute: content.title}, openGraph: {...metadata.openGraph, type: 'article', publishedTime: guide.published, modifiedTime: guide.updated ?? guide.published}};
}
/** A guide article: its h1 and introduction, the sections, an optional closing line and questions. */
export default async function GuidePage({params}: PageProps<'/[locale]/rehber/[slug]'>) {
  const {locale, slug} = await params;
  setRequestLocale(locale);
  const guide = findGuide(slug, locale);
  if (!guide) notFound();
  if (guide.slug[localeOf(locale)] !== slug) permanentRedirect({href: guideHref(guide, locale), locale});
  const content = await pageContent(locale, 'Guides.articles', guide.key);
  if (!content) notFound();
  const [t, n, s] = await Promise.all([getTranslations('Guides'), getTranslations('Nav'), getTranslations('SeoPages')]);
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'tr-TR', {dateStyle: 'long'}).format(new Date(guide.updated ?? guide.published));
  return <main id="main" className="container page-section guide-page">
    <Breadcrumbs label={n('breadcrumb')} items={[{label: n('home'), href: '/'}, {label: t('title'), href: '/rehber'}, {label: content.h1}]}/>
    <article className="guide-article">
      <header className="guide-head">
        <span className="eyebrow">{t('eyebrow')}</span>
        <h1>{content.h1}</h1>
        <p className="guide-date"><time dateTime={guide.updated ?? guide.published}>{date}</time></p>
        <div className="guide-art"><Image src={guide.image} alt="" fill sizes="(max-width: 860px) 100vw, 820px" priority/></div>
      </header>
      <div className="page-content-body">
        <div className="page-content-intro"><RichBlocks blocks={content.intro} locale={locale}/></div>
        {content.sections.map((section, index) => <section key={index} className="page-content-section"><h2>{section.title}</h2><RichBlocks blocks={section.blocks} locale={locale}/></section>)}
        {content.closing.length > 0 && <div className="page-content-closing"><RichBlocks blocks={content.closing} locale={locale}/></div>}
      </div>
      {content.faq.length > 0 && <section className="page-content-faq"><h2>{s('faqTitle')}</h2><FaqList items={content.faq.map((item, index) => ({id: `q${index}`, ...item}))}/></section>}
    </article>
    <FaqJsonLd items={content.faq}/>
    {siteUrl && <JsonLd data={{'@context': 'https://schema.org', '@type': 'Article', headline: content.h1, description: content.description, image: [absoluteAsset(guide.image)], datePublished: guide.published, dateModified: guide.updated ?? guide.published, inLanguage: locale === 'en' ? 'en-GB' : 'tr-TR', mainEntityOfPage: absoluteUrl(locale, code => guideHref(guide, code)), author: {'@type': 'Organization', name: 'Trésor', url: siteUrl}, publisher: {'@type': 'Organization', '@id': `${siteUrl}/#organization`, name: 'Trésor', logo: {'@type': 'ImageObject', url: `${siteUrl}/images/logo.webp`}}}}/>}
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('title'), page: '/rehber'}, {name: content.h1, page: code => guideHref(guide, code)}]}/>
  </main>;
}
