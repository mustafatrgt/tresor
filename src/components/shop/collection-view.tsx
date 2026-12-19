import type {Metadata} from 'next';
import {getTranslations} from 'next-intl/server';
import {CategoryHero, categoryLead, categoryTitle} from './category-hero';
import {Catalog} from './catalog';
import {PageContentBlock} from './page-content';
import type {Crumb} from '@/components/breadcrumbs';
import {absoluteUrl, BreadcrumbJsonLd, JsonLd, pageMetadata, siteUrl, type PageHref} from '@/lib/seo';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {filterCatalogue, sortProducts} from '@/lib/merchandising';
import {productHref} from '@/lib/product-path';
import {collectionPageHref, type CollectionPage} from '@/lib/collection-pages';
import {pageContent} from '@/lib/seo-content';

/** The products a category page lists, in the catalogue's default order (as search engines and shoppers first see them). */
async function listedProducts(category: string) {
  const {products} = await storeCatalogue();
  return sortProducts(filterCatalogue(products, category, ''), 'featured');
}

/** The page's own address, its parent step and its copy (null when the page has none). */
async function pageParts(page: CollectionPage | null, locale: string) {
  const href: PageHref = page ? code => collectionPageHref(page, code) : '/koleksiyonlar';
  const content = await pageContent(locale, 'SeoPages.pages', page ? page.content ?? '' : 'collection');
  return {href, content};
}

export async function collectionMetadata(page: CollectionPage | null, locale: string): Promise<Metadata> {
  const {href, content} = await pageParts(page, locale);
  if (content) return {...pageMetadata(locale, href, content.title, content.description), title: {absolute: content.title}};
  const id = page?.id ?? '';
  // An empty category stays out of search results until products are added; its links are still followed.
  const empty = (await listedProducts(id)).length === 0;
  const metadata = pageMetadata(locale, href, await categoryTitle(id), await categoryLead(id));
  return empty ? {...metadata, robots: {index: false, follow: true}} : metadata;
}

/**
 * A collection page: the banner (with the page's h1), the catalogue filtered to the category, then the page's text
 * and questions. `page` null is the whole collection (/koleksiyonlar).
 */
export async function CollectionView({page, locale}: {page: CollectionPage | null; locale: string}) {
  const {href, content} = await pageParts(page, locale);
  const category = page?.id ?? '';
  const [listed, p, n, s, d] = await Promise.all([listedProducts(category), getTranslations('Products'), getTranslations('Nav'), getTranslations('Shop'), getTranslations('SpecialDays')]);
  const parent: Crumb | undefined = !page ? undefined : page.kind === 'occasion' ? {label: d('eyebrow'), href: '/ozel-gunler'} : {label: s('collection'), href: '/koleksiyonlar'};
  const title = page ? await categoryTitle(category) : content?.h1 ?? await categoryTitle('');
  return <main id="main" className="container page-section">
    <CategoryHero category={category} heading={content?.h1} parent={parent}/>
    <Catalog key={category} category={category}/>
    {content && <PageContentBlock content={content}/>}
    {siteUrl && listed.length > 0 && <JsonLd data={{'@context': 'https://schema.org', '@type': 'ItemList', itemListElement: listed.map((product, index) => ({'@type': 'ListItem', position: index + 1, url: absoluteUrl(locale, code => productHref(product, code)), name: p.raw(`${product.id}.name`)}))}}/>}
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, ...(parent ? [{name: parent.label, page: page?.kind === 'occasion' ? '/ozel-gunler' as const : '/koleksiyonlar' as const}] : []), {name: title, page: href}]}/>
  </main>;
}
