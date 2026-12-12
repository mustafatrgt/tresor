import {getTranslations, setRequestLocale} from 'next-intl/server';
import {CategoryHero} from '@/components/shop/category-hero';
import {Catalog} from '@/components/shop/catalog';
import {absoluteUrl, BreadcrumbJsonLd, JsonLd, pageMetadata, siteUrl} from '@/lib/seo';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {filterCatalogue, sortProducts} from '@/lib/merchandising';
import {productHref} from '@/lib/product-path';
export async function generateMetadata({params}: PageProps<'/[locale]/koleksiyonlar'>) {const {locale} = await params; const t = await getTranslations({locale, namespace: 'Shop'}); return pageMetadata(locale, '/koleksiyonlar', t('collection'), t('intro'));}
export default async function CollectionPage({params, searchParams}: PageProps<'/[locale]/koleksiyonlar'>) {
  const {locale} = await params; setRequestLocale(locale); const query = await searchParams; const occasion = typeof query.occasion === 'string' ? query.occasion : ''; const category = typeof query.category === 'string' ? query.category : '';
  // The products the page lists, in its default order, so search engines see the same list as the shopper.
  const [{products}, p, n, t] = await Promise.all([storeCatalogue(), getTranslations('Products'), getTranslations('Nav'), getTranslations('Shop')]);
  const listed = sortProducts(filterCatalogue(products, category, occasion), 'featured');
  return <main id="main" className="container page-section"><CategoryHero category={category} occasion={occasion}/><Catalog key={`${occasion}-${category}`} initialOccasion={occasion} category={category}/>
    {siteUrl && listed.length > 0 && <JsonLd data={{'@context': 'https://schema.org', '@type': 'ItemList', itemListElement: listed.map((product, index) => ({'@type': 'ListItem', position: index + 1, url: absoluteUrl(locale, code => productHref(product, code)), name: p.raw(`${product.id}.name`)}))}}/>}
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('collection'), page: '/koleksiyonlar'}]}/>
  </main>;
}
