import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Builder} from '@/components/shop/builder';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/kutunu-tasarla'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Builder'}); return pageMetadata(locale, '/kutunu-tasarla', t('title'), t('intro'));}
export default async function BuilderPage({params, searchParams}: PageProps<'/[locale]/kutunu-tasarla'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Builder'); const query = await searchParams; const occasion = typeof query.occasion === 'string' ? query.occasion : ''; return <main id="main" className="container page-section builder-page"><div className="page-intro"><span className="eyebrow">Trésor · L’art d’offrir</span><h1>{t('title')}</h1><p>{t('intro')}</p></div><Builder key={occasion} initialOccasion={occasion}/></main>;}
