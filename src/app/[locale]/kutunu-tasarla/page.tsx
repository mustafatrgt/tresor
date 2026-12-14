import {getTranslations, setRequestLocale} from 'next-intl/server';
import {ProductPersonalizer} from '@/components/shop/product-personalizer';
import {Link, redirect} from '@/i18n/navigation';
import {Builder} from '@/components/shop/builder';
import {pageMetadata} from '@/lib/seo';
import {boxBuilderEnabled} from '@/lib/features';
export async function generateMetadata({params}: PageProps<'/[locale]/kutunu-tasarla'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Builder'}); return pageMetadata(locale, '/kutunu-tasarla', t('title'), t('intro'));}
export default async function BuilderPage({params, searchParams}: PageProps<'/[locale]/kutunu-tasarla'>) {const {locale} = await params; setRequestLocale(locale); if (!boxBuilderEnabled) redirect({href: '/koleksiyonlar', locale}); const t = await getTranslations('Personalizer'); const query = await searchParams; const occasion = typeof query.occasion === 'string' ? query.occasion : ''; return <main id="main" className="container page-section builder-page"><div className="page-intro"><span className="eyebrow">Trésor · L’art d’offrir</span><h1>{t('title')}</h1><p>{t('intro')}</p></div><p className="personalizer-demo-note"><span>{t('demo')}</span><Link href={query.mode==='classic'?'/kutunu-tasarla':{pathname:'/kutunu-tasarla',query:{mode:'classic'}}} className="personalizer-mode-link">{t(query.mode==='classic'?'tryNew':'oldFlow')}</Link></p>{query.mode==='classic'?<Builder key={occasion} initialOccasion={occasion}/>:<ProductPersonalizer key={occasion} initialOccasion={occasion}/>}</main>;}
