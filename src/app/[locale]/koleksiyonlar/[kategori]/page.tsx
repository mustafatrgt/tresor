import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {permanentRedirect} from '@/i18n/navigation';
import {CollectionView, collectionMetadata} from '@/components/shop/collection-view';
import {collectionPageHref, collectionPages, findCollectionPage} from '@/lib/collection-pages';

/** Every category is built ahead, under its address in each language. */
export function generateStaticParams({params: {locale}}: {params: {locale: string}}) {
  return collectionPages.filter(page => page.kind === 'collection').map(page => ({kategori: page.slug[locale === 'en' ? 'en' : 'tr']}));
}
export async function generateMetadata({params}: PageProps<'/[locale]/koleksiyonlar/[kategori]'>) {
  const {locale, kategori} = await params;
  const page = findCollectionPage('collection', kategori, locale);
  if (!page) return {title: (await getTranslations({locale, namespace: 'Error'}))('metaTitle'), robots: {index: false, follow: false}};
  return collectionMetadata(page, locale);
}
export default async function CategoryPage({params}: PageProps<'/[locale]/koleksiyonlar/[kategori]'>) {
  const {locale, kategori} = await params;
  setRequestLocale(locale);
  const page = findCollectionPage('collection', kategori, locale);
  if (!page) notFound();
  // The other language's address (an old link, a language switch) forwards to this language's own one.
  if (page.slug[locale === 'en' ? 'en' : 'tr'] !== kategori) permanentRedirect({href: collectionPageHref(page, locale), locale});
  return <CollectionView page={page} locale={locale}/>;
}
