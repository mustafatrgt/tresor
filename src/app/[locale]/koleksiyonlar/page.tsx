import {getTranslations, setRequestLocale} from 'next-intl/server';
import {CategoryHero} from '@/components/shop/category-hero';
import {Catalog} from '@/components/shop/catalog';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/koleksiyonlar'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Shop'}); return pageMetadata(locale, '/koleksiyonlar', t('collection'), t('intro'));}
export default async function CollectionPage({params, searchParams}: PageProps<'/[locale]/koleksiyonlar'>) {
  const {locale} = await params; setRequestLocale(locale); const query = await searchParams; const occasion = typeof query.occasion === 'string' ? query.occasion : ''; const category = typeof query.category === 'string' ? query.category : '';
  return <main id="main" className="container page-section"><CategoryHero category={category} occasion={occasion}/><Catalog key={`${occasion}-${category}`} initialOccasion={occasion} category={category}/></main>;
}
