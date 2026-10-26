import {getTranslations, setRequestLocale} from 'next-intl/server';

export default async function HomePage({params}: PageProps<'/[locale]'>) {
  const {locale} = await params;
  setRequestLocale(locale);

  const t = await getTranslations();

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      {/* Logo kilidi — kanvastaki stil sayfasıyla aynı kurgu */}
      <h1 className="font-display text-gold-bright text-5xl font-normal tracking-display sm:text-7xl">
        {t('Brand.name')}
      </h1>

      <p className="font-display text-gold mt-4 text-lg tracking-[0.32em] sm:text-xl">
        {t('Brand.motto')}
      </p>

      {/* Altın hairline ayraç — ortada ✦ */}
      <div
        className="mt-8 flex w-full max-w-sm items-center gap-4"
        aria-hidden="true"
      >
        <span className="bg-gold-deep h-px flex-1" />
        <span className="text-gold text-xs">✦</span>
        <span className="bg-gold-deep h-px flex-1" />
      </div>

      <p className="text-gold mt-8 text-xs tracking-[0.3em] sm:text-sm">
        {t('Brand.categories')}
      </p>

      <p className="text-ink-inverse/40 mt-16 text-xs tracking-[0.3em] uppercase">
        {t('Home.comingSoon')}
      </p>
    </main>
  );
}
