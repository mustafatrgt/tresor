import {bagCatalogue,storeCatalogue} from '@/lib/commerce/catalogue';
import {SetShowcase} from '@/components/shop/set-showcase';
import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {JsonLd, pageMetadata, siteUrl} from '@/lib/seo';
import {HeroStage} from '@/components/home/hero-stage';
import {ProductCard} from '@/components/shop/product-card';
import {ProductGrid} from '@/components/shop/product-grid';
import {FaqSection} from '@/components/shop/faq';
import {Divider, Icon} from '@/components/ui';
import {boxBuilderEnabled} from '@/lib/features';
import {categoryHref} from '@/lib/collection-pages';
import {GiftScenes} from '@/components/home/gift-scenes';

/** What the story section promises: only what checkout and delivery already guarantee. */
const storyPoints = [['sameDay', 'clock'], ['courier', 'courier'], ['card', 'pen'], ['slot', 'check']] as const;
/** Internal links to the busiest category and special-day pages, with the words people search for. */
const storyLinks = [['birthday', 'dogum-gunu'], ['valentines', 'sevgiliye-ozel'], ['mothers', 'anneler-gunu'], ['teachers', 'ogretmenler-gunu'], ['flowers', 'cicekler'], ['flowersAndDesserts', 'cicek-ve-tatli'], ['newYear', 'yilbasi'], ['graduation', 'mezuniyet']] as const;
export async function generateMetadata({params}: PageProps<'/[locale]'>) {
  const {locale} = await params; const t = await getTranslations({locale, namespace: 'Metadata'});
  return {...pageMetadata(locale, '/', t('title'), t('description')), title: {absolute: t('title')}};
}
export default async function HomePage({params}: PageProps<'/[locale]'>) {
  const {products,sets} = await storeCatalogue();
  const bag = await bagCatalogue();
  const {locale} = await params; setRequestLocale(locale);
  const t = await getTranslations('Home'); const o = await getTranslations('Occasions'); const n = await getTranslations('Nav'); const h = await getTranslations('Help'); const f = await getTranslations('ProductFaq');
  return <main id="main"><HeroStage skipLabel={t('skipIntro')}><div className="hero-copy container"><span className="eyebrow">{t('eyebrow')}</span><h1>{t('title')}</h1><Divider/><div className="hero-buttons">{boxBuilderEnabled ? <><Link href="/kutunu-tasarla" className="button button-light">{t('design')}<Icon name="arrow"/></Link><Link href="/koleksiyonlar" className="text-link">{t('explore')}</Link></> : <Link href="/koleksiyonlar" className="button button-light">{t('explore')}<Icon name="arrow"/></Link>}</div><div className="hero-showpiece"><Image src="/images/hero/votre-palais-kaide.webp" alt={t('showpieceAlt')} width={1400} height={910} data-stage-spot="" loading="eager" fetchPriority="high" sizes="(max-width: 599px) 92vw, 640px"/></div></div></HeroStage>
  <section id="koleksiyon" className="category-section"><div className="container category-grid">{([{category:'douceurs',label:'categorySweets',image:'categories/patisserie.webp'},{category:'fleurs',label:'categoryFlowers',image:'categories/flowers.webp'},{category:'cadeaux',label:'categoryGifts',image:'box-valentines.webp'}] as const).map(({category,label,image}) => <Link href={categoryHref(category === 'fleurs' ? 'cicekler' : category, locale)} className="category-card" key={category}><div className={`category-image category-image-${category}`}><Image src={`/images/${image}`} alt="" fill sizes="(max-width: 699px) 112px, 30vw"/></div><div className="category-caption"><h2>{t(label)}</h2><Icon name="arrow"/></div></Link>)}</div></section>
  <section className="section container"><div className="section-heading"><div><span className="eyebrow">Douceurs</span><h2>{(await getTranslations('Shop'))('standardProducts')}</h2></div><Link href={categoryHref('douceurs', locale)} className="text-link">{n('all')}<Icon name="arrow"/></Link></div><ProductGrid>{products.filter(product => product.kind === 'standard').map(product => <ProductCard key={product.id} product={product}/>)}</ProductGrid></section>
  <SetShowcase sets={sets} bag={bag}/>
  <section className="section container featured-section"><div className="section-heading"><div><span className="eyebrow">{t('featuredLabel')}</span><h2>{t('featured')}</h2></div><Link href="/koleksiyonlar" className="text-link">{n('all')}<Icon name="arrow"/></Link></div><ProductGrid>{products.filter(product => product.kind === 'gift').map(product => <ProductCard product={product} key={product.id}/>)}</ProductGrid></section>
  <section className="story-section" aria-labelledby="home-story-title"><div className="container story-grid"><GiftScenes/><div className="story-copy"><span className="eyebrow">{t('storyLabel')}</span><h2 id="home-story-title">{t('storyTitle')}</h2><Divider/><p>{t('storyText')}</p>
    <ul className="story-points">{storyPoints.map(([key, icon]) => <li key={key}><Icon name={icon}/><div><h3>{t(`storyPoints.${key}.title`)}</h3><p>{t(`storyPoints.${key}.text`)}</p></div></li>)}</ul></div>
    <div className="story-footer"><nav className="story-links" aria-labelledby="home-story-links"><h3 id="home-story-links" className="eyebrow">{t('storyLinksTitle')}</h3><ul>{storyLinks.map(([key, id]) => <li key={key}><Link href={categoryHref(id, locale)}>{t(`storyLinks.${key}`)}</Link></li>)}</ul></nav>
    <Link href="/hikayemiz" className="button button-outline">{t('storyLink')}<Icon name="arrow"/></Link></div></div></section>
  <section className="values container">{(['craft', 'personal', 'keep'] as const).map((key, i) => <div key={key}><Icon name={(['flower', 'spark', 'gift'] as const)[i]}/><div><h2>{t(key)}</h2><p>{t(`${key}Text`)}</p></div></div>)}</section>
  {boxBuilderEnabled && <section className="custom-section"><div className="container custom-grid"><div><span className="eyebrow">{t('customLabel')}</span><h2>{t('customTitle')}</h2><p>{t('customText')}</p><Link href="/kutunu-tasarla" className="button">{t('design')}<Icon name="arrow"/></Link></div><div className="custom-image"><Image src="/images/box-mothers.webp" alt={o('mothers')} fill sizes="(max-width: 700px) 90vw, 40vw"/></div></div></section>}
  <FaqSection className="container" id="home-faq-title" eyebrow="Trésor" title={t('faqTitle')} text={f('more')} link={{href: '/yardim', label: f('all'), icon: 'arrow'}}
    items={([['box', 1], ...(boxBuilderEnabled ? [['design', 2] as const] : []), ['order', 3]] as const).map(([id, n]) => ({id, question: h(`q${n}`), answer: h(`a${n}`)}))}/>
  {/* The site record tells search engines the shop's name; it points at the domain's home page in both languages. */}
  {siteUrl && <JsonLd data={{'@context': 'https://schema.org', '@graph': [
    {'@type': 'Organization', '@id': `${siteUrl}/#organization`, name: 'Trésor', url: siteUrl, logo: `${siteUrl}/images/logo.webp`, description: (await getTranslations('Metadata'))('description')},
    {'@type': 'WebSite', '@id': `${siteUrl}/#website`, name: 'Trésor', url: `${siteUrl}/`, inLanguage: locale === 'en' ? 'en' : 'tr', publisher: {'@id': `${siteUrl}/#organization`}}
  ]}}/>}
  </main>;
}
