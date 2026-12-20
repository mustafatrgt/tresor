import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {permanentRedirect} from '@/i18n/navigation';
import {CollectionView, collectionMetadata} from '@/components/shop/collection-view';
import {OccasionVisit} from '@/components/shop/occasion-visit';
import {collectionPageHref, collectionPages, findCollectionPage} from '@/lib/collection-pages';

/** Every special day is built ahead, under its address in each language; the address stays the same every year. */
export function generateStaticParams({params: {locale}}: {params: {locale: string}}) {
  return collectionPages.filter(page => page.kind === 'occasion').map(page => ({gun: page.slug[locale === 'en' ? 'en' : 'tr']}));
}
export async function generateMetadata({params}: PageProps<'/[locale]/ozel-gunler/[gun]'>) {
  const {locale, gun} = await params;
  const page = findCollectionPage('occasion', gun, locale);
  if (!page) return {title: (await getTranslations({locale, namespace: 'Error'}))('metaTitle'), robots: {index: false, follow: false}};
  return collectionMetadata(page, locale);
}
export default async function OccasionPage({params}: PageProps<'/[locale]/ozel-gunler/[gun]'>) {
  const {locale, gun} = await params;
  setRequestLocale(locale);
  const page = findCollectionPage('occasion', gun, locale);
  if (!page) notFound();
  if (page.slug[locale === 'en' ? 'en' : 'tr'] !== gun) permanentRedirect({href: collectionPageHref(page, locale), locale});
  return <><OccasionVisit id={page.id}/><CollectionView page={page} locale={locale}/></>;
}
