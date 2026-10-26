import {getTranslations, setRequestLocale} from 'next-intl/server';
import {menuCategories} from '@/lib/menu-categories';
import {Catalog} from '@/components/shop/catalog';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}: PageProps<'/[locale]/koleksiyonlar'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Shop'}); return pageMetadata(locale, '/koleksiyonlar', t('collection'), t('intro'));}
export default async function CollectionPage({params, searchParams}: PageProps<'/[locale]/koleksiyonlar'>) {
  const {locale} = await params; setRequestLocale(locale); const t = await getTranslations('Shop'); const query = await searchParams; const occasion = typeof query.occasion === 'string' ? query.occasion : ''; const category = typeof query.category === 'string' ? query.category : ''; const selectedCategory = menuCategories.find(item => item.id === category); const c = await getTranslations('CategoryMenu');
  return <main id="main" className="container page-section"><div className="page-intro"><span className="eyebrow">{t('collection')}</span><h1>{selectedCategory ? c(selectedCategory.key) : t('title')}</h1><p>{t('intro')}</p></div><Catalog key={`${occasion}-${category}`} initialOccasion={occasion} category={category}/></main>;
}
