import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {BreadcrumbJsonLd, pageMetadata} from '@/lib/seo';
import {guideHref, guides} from '@/lib/guides';
export async function generateMetadata({params}: PageProps<'/[locale]/rehber'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Guides'}); return pageMetadata(locale, '/rehber', t('title'), t('intro'));}
/** The list of guide articles, newest first. */
export default async function GuidesPage({params}: PageProps<'/[locale]/rehber'>) {
  const {locale} = await params; setRequestLocale(locale);
  const t = await getTranslations('Guides'), n = await getTranslations('Nav');
  return <main id="main" className="container page-section guide-index">
    <Breadcrumbs label={n('breadcrumb')} items={[{label: n('home'), href: '/'}, {label: t('title')}]}/>
    <div className="page-intro"><span className="eyebrow">{t('eyebrow')}</span><h1>{t('title')}</h1><p>{t('intro')}</p></div>
    <ul className="guide-list">{guides.map(guide => <li key={guide.key}><Link className="guide-card" href={guideHref(guide, locale)}><span className="guide-card-mark" aria-hidden="true">✦</span><h2>{String(t.raw(`articles.${guide.key}.h1`))}</h2><p>{String(t.raw(`articles.${guide.key}.description`))}</p><span className="guide-card-cta">{t('read')}<Icon name="arrow"/></span></Link></li>)}</ul>
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('title'), page: '/rehber'}]}/>
  </main>;
}
