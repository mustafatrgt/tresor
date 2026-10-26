import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Checkout} from '@/components/shop/checkout';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Checkout'}); return pageMetadata(locale, '/odeme', t('label'), t('notice'), undefined, true);}
export default async function CheckoutPage({params}: PageProps<'/[locale]/odeme'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Checkout'); return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div><Checkout/></main>;}
