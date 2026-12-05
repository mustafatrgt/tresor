import {getTranslations, setRequestLocale} from 'next-intl/server';
import {FavoritesList} from '@/components/shop/favorites-list';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/favorilerim'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Favorites'}); return pageMetadata(locale, '/favorilerim', t('label'), t('title'), undefined, true);}
export default async function FavoritesPage({params}: PageProps<'/[locale]/favorilerim'>) {const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Favorites'); return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('label')}</span><h1>{t('title')}</h1></div><FavoritesList/></main>;}
