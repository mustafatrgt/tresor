import {getTranslations, setRequestLocale} from 'next-intl/server';
import {CartView} from '@/components/shop/cart-view';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/sepet'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Cart'}); return pageMetadata(locale, '/sepet', t('label'), t('title'), undefined, true);}
export default async function CartPage({params}: PageProps<'/[locale]/sepet'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Cart'); return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div><CartView/></main>;}
