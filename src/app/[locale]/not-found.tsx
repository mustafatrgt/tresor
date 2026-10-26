import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
export default async function NotFound() {const t = await getTranslations('Error'); return <main id="main" className="container empty-state"><h1>{t('title')}</h1><p>{t('text')}</p><Link href="/" className="button">{t('home')}</Link></main>;}
