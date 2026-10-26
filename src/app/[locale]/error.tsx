'use client';
import {useTranslations} from 'next-intl';
export default function ErrorPage({reset}: {reset: () => void}) {const t = useTranslations('Error'); return <main id="main" className="container empty-state"><h1>{t('unexpected')}</h1><button onClick={reset} className="button">{t('retry')}</button></main>;}
