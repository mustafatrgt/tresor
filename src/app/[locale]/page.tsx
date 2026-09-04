import {getTranslations, setRequestLocale} from 'next-intl/server';

export default async function HomePage({params}: PageProps<'/[locale]'>) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations();

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">
        {t('Brand.name')}
      </h1>
      <p className="text-balance opacity-70">{t('Brand.tagline')}</p>
      <p className="text-sm uppercase tracking-[0.2em] opacity-40">
        {t('Home.comingSoon')}
      </p>
    </main>
  );
}
