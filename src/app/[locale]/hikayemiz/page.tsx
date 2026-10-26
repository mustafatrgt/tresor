import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {pageMetadata} from '@/lib/seo';
import {Link} from '@/i18n/navigation';
export async function generateMetadata({params}: PageProps<'/[locale]/hikayemiz'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'About'}); return pageMetadata(locale, '/hikayemiz', t('label'), t('intro'));}
export default async function AboutPage({params}: PageProps<'/[locale]/hikayemiz'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('About'); const n = await getTranslations('Nav'); return <main id="main" className="container page-section prose-page"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div><p>{t('intro')}</p><div className="wide-image"><Image src="/images/box-teacher-open.webp" alt={t('title')} fill sizes="(max-width: 900px) 90vw, 860px"/></div><p>{t('text')}</p><h2>{t('second')}</h2><p>{t('secondText')}</p><Link href="/kutunu-tasarla" className="button">{n('boxes')} →</Link></main>;}
