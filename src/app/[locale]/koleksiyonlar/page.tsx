import {setRequestLocale} from 'next-intl/server';
import {CollectionView, collectionMetadata} from '@/components/shop/collection-view';

// Old filtered addresses (?category=, ?occasion=) are sent to their own pages by src/proxy.ts.
export async function generateMetadata({params}: PageProps<'/[locale]/koleksiyonlar'>) {const {locale} = await params; return collectionMetadata(null, locale);}
export default async function CollectionPage({params}: PageProps<'/[locale]/koleksiyonlar'>) {
  const {locale} = await params; setRequestLocale(locale);
  return <CollectionView page={null} locale={locale}/>;
}
