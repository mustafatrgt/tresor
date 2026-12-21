import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {BreadcrumbJsonLd, pageMetadata} from '@/lib/seo';
import {Link} from '@/i18n/navigation';
import {boxBuilderEnabled} from '@/lib/features';
export async function generateMetadata({params}: PageProps<'/[locale]/hikayemiz'>) {
 const {locale}=await params;
 const t=await getTranslations({locale,namespace:'About'});
 return pageMetadata(locale,'/hikayemiz',t('label'),t('metaDescription'));
}
export default async function AboutPage({params}: PageProps<'/[locale]/hikayemiz'>) {
 const {locale}=await params;
 setRequestLocale(locale);
 const t=await getTranslations('About');
 const n=await getTranslations('Nav');
 return <main id="main" className="container page-section prose-page about-page">
  <div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div>
  <p>{t('intro')}</p>
  <div className="wide-image"><Image src="/images/story-votre-palais.webp" alt={t('imageAlt')} fill sizes="(max-width: 900px) 90vw, 860px"/></div>
  <section><h2>{t('storyTitle')}</h2><p>{t('text')}</p></section>
  <section><h2>{t('tasteTitle')}</h2><p>{t('tasteText')}</p></section>
  <section><h2>{t('momentsTitle')}</h2><p>{t('momentsText')}</p></section>
  <section><h2>{t('second')}</h2><p>{t('secondText')}</p></section>
  <section><h2>{t('careTitle')}</h2><p>{t('careText')}</p></section>
  <section><h2>{t('deliveryTitle')}</h2><p>{t('deliveryText')}</p></section>
  <p>{t('closing')}</p>
  <div className="about-actions"><Link href="/koleksiyonlar" className="button">{t('explore')} →</Link>{boxBuilderEnabled && <Link href="/kutunu-tasarla" className="button">{t('design')} →</Link>}</div>
 <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('label'), page: '/hikayemiz'}]}/>
 </main>;
}
