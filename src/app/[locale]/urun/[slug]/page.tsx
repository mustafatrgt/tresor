import {boxKind} from '@/components/shop/box-kind';
import fiestaStyles from '@/components/shop/fiesta.module.css';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {recommendedProducts} from '@/lib/commerce/recommendations';
import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {productImageUrl} from '@/lib/catalog';
import {absoluteAsset, absoluteUrl, BreadcrumbJsonLd, JsonLd, pageMetadata, siteUrl} from '@/lib/seo';
import {Suspense, type CSSProperties} from 'react';
import Image from 'next/image';
import {Icon} from '@/components/ui';
import {Stars} from '@/components/shop/stars';
import {productReviews} from '@/lib/commerce/reviews';
import {ProductOptions,ProductOptionsFromUrl} from '@/components/shop/product-options';
import {ProductGallery} from '@/components/shop/product-gallery';
import {ProductReviews} from '@/components/shop/product-reviews';
import {ProductFaq} from '@/components/shop/product-faq';
import {ProductAssurances} from '@/components/shop/product-assurances';
import {ProductCard} from '@/components/shop/product-card';
import {ProductGrid} from '@/components/shop/product-grid';
import {PriceTag,ProductBadges} from '@/components/shop/merch';
import {redirect} from '@/i18n/navigation';
import {Breadcrumbs} from '@/components/breadcrumbs';
import {findBySlug, localizedSlug, productHref} from '@/lib/product-path';
import {categoryHref} from '@/lib/collection-pages';
import {FavoriteButton} from '@/components/shop/favorites-provider';
import {ProductShare} from '@/components/shop/product-share';
import {SameDayCountdown} from '@/components/shop/same-day-countdown';
import {RecentlyViewed} from '@/components/shop/recently-viewed';
import {allergens as allergenOrder, formatSize, formatWeight, hasMeasures, pieceWeight} from '@/lib/commerce/product-facts';
import {flavorName, flavorNote} from '@/lib/commerce/product-flavors';
import {FactIcon} from '@/components/fact-icons';
import {InfoSummary} from '@/components/shop/info-summary';
import {storeSettings} from '@/lib/settings';
import {readCutoff, readWindows, sameDayDeadline} from '@/lib/commerce/delivery-windows';

/** Every product on sale is built ahead, under its address in each language; products added later are built on first visit. */
export async function generateStaticParams({params: {locale}}: {params: {locale: string}}) {
  const {products} = await storeCatalogue();
  return products.map(product => ({slug: localizedSlug(product, locale)}));
}
export async function generateMetadata({params}: PageProps<'/[locale]/urun/[slug]'>) {
  const {locale, slug} = await params;
  const {products} = await storeCatalogue();
  const product = findBySlug(products, slug, locale);
  if (!product) return {title: (await getTranslations({locale, namespace: 'Error'}))('metaTitle'), robots: {index: false, follow: false}};
  const t = await getTranslations({locale, namespace: 'Products'});
  return pageMetadata(locale, code => productHref(product, code), t.raw(`${product.id}.name`), t.raw(`${product.id}.description`), product.image ? productImageUrl(product.image) : '/images/logo.webp');
}
export default async function ProductPage({params}: PageProps<'/[locale]/urun/[slug]'>) {
  const {locale, slug} = await params;
  setRequestLocale(locale);
  const {products,addons,sets:allSets,areas} = await storeCatalogue();
  const product = findBySlug(products, slug, locale);
  if (!product) notFound();
  // The other language's address (an old link, a language switch) forwards to this language's own one.
  if (localizedSlug(product, locale) !== slug) redirect({href: productHref(product, locale), locale});
  const sets = allSets.filter(set => set.productId === product.id);
  const hours = await storeSettings();
  const deadline = sameDayDeadline(readWindows(hours.delivery_windows), readCutoff(hours.delivery_cutoff_minutes));
  const t = await getTranslations('Shop');
  const p = await getTranslations('Products');
  const o = await getTranslations('Occasions');
  const n = await getTranslations('Nav');
  const c = await getTranslations(product.details?.namespace ?? 'ProductInfo');
  const recommendations = await recommendedProducts(product.id);
  const name = p.raw(`${product.id}.name`);
  const standard = product.kind === 'standard';
  const details = product.details;
  const stored = product.facts ?? {}, measures = hasMeasures(stored);
  // A box contains whatever any of its flavours contains, so the summary can never list less than the flavours do.
  const flavorAllergens = (product.flavors ?? []).filter(flavor => flavor.allergens.length > 0);
  const contains = stored.allergens ? allergenOrder.filter(a => stored.allergens!.contains.includes(a) || flavorAllergens.some(flavor => flavor.allergens.includes(a))) : [];
  const facts = stored.allergens ? {...stored, allergens: {contains, traces: stored.allergens.traces.filter(a => !contains.includes(a))}} : stored;
  const storage = (locale === 'en' ? facts.storage?.en : facts.storage?.tr) ?? facts.storage?.tr ?? facts.storage?.en;
  const [fx, al, r, reviews] = await Promise.all([getTranslations('ProductInfo'), getTranslations('Allergens'), getTranslations('Reviews'), productReviews(product.id)]);
  // The score beside the price links down to the reviews; it shows once a review is approved.
  const reviewCount = reviews?.count ?? 0, reviewAverage = reviews?.average ?? 0;
  const score = new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  // One line under the allergen heading, so the answer shows before the panel is opened.
  const list = new Intl.ListFormat(locale === 'en' ? 'en-GB' : 'tr-TR', {style: 'long', type: 'conjunction'});
  const allergenHint = facts.allergens && (facts.allergens.contains.length
    ? fx('hintContains', {list: list.format(facts.allergens.contains.map(x => al(`${x}.name`)))})
    : facts.allergens.traces.length ? fx('hintTraces', {list: list.format(facts.allergens.traces.map(x => al(`${x}.name`)))}) : fx('hintNone'));
  const related = products.filter(p => p.id !== product.id && p.kind === product.kind);
  // Search results show the price, stock and star rating from this record; a field without real data is left out, never filled in.
  const url = absoluteUrl(locale, code => productHref(product, code));
  const productJsonLd = {'@context': 'https://schema.org', '@type': 'Product', name, description: p.raw(`${product.id}.description`), url,
    ...(product.image ? {image: [absoluteAsset(productImageUrl(product.image))]} : {}), sku: product.slug, brand: {'@type': 'Brand', name: 'Trésor'},
    ...(product.price !== null ? {offers: {'@type': 'Offer', url, price: (product.price / 100).toFixed(2), priceCurrency: 'TRY', itemCondition: 'https://schema.org/NewCondition',
      // While orders are paused in the panel nothing can be bought, so the listing must not claim stock.
      availability: product.soldOut || !hours.orders_open ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'}} : {}),
    ...(reviewCount > 0 ? {aggregateRating: {'@type': 'AggregateRating', ratingValue: Math.round(reviewAverage * 10) / 10, reviewCount, bestRating: 5, worstRating: 1}} : {})};
  // Flavours from the panel win; the boxes still described in code fall back to their message texts.
  const flavors = product.flavors?.length
    ? product.flavors.map((flavor, index) => ({key: `${index}`, name: flavorName(flavor, locale), note: flavorNote(flavor, locale), image: flavor.image}))
    : (details?.flavors ?? []).map(id => ({key: id, name: c.raw(`flavors.${id}.name`) as string, note: '', image: details?.flavorImages?.[id] ?? null}));
  const deliveryNote = deadline ? <SameDayCountdown deadline={deadline}/> : null;
  return <main id="main" className="container page-section" data-product-id={product.id}>
    <Breadcrumbs label={n('breadcrumb')} items={[{label: n('home'), href: '/'}, {label: t('collection'), href: '/koleksiyonlar'}, ...(standard ? [{label: t('standardProducts'), href: categoryHref('douceurs', locale)}] : []), {label: name}]}/>
    <div className="product-detail">
      {boxKind(product.mainProductId??product.id) && <div id="box-stage" className={fiestaStyles.stage}/>}
      <ProductGallery key={product.id} product={product}/>
      <div className="product-info">
        {/* "New", "Bestseller" and discount sit on the category line above the name, not between the name and price. */}
        <div className="product-eyebrow">
          <span className={`badge ${product.occasion ? `occasion-${product.occasion}` : 'standard-badge'}`}>{product.occasion ? o(product.occasion) : t(standard ? 'standardProducts' : 'collection')}</span>
          <ProductBadges product={product}/>
        </div>
        <h1>{name}</h1>
        <div className="product-price-row">
          <p className="product-price"><PriceTag product={product} vat/></p>
          {reviewCount > 0 && <a href="#reviews" className="product-rating"><Stars value={reviewAverage} size="sm"/><span>{r('ratingLine', {average: score.format(reviewAverage), count: reviewCount})}</span></a>}
        </div>
        <div className="product-utility">{product.price !== null && <FavoriteButton productId={product.id} name={name} withLabel/>}<ProductShare name={name}/></div>
        <p className="product-description product-lead">{p.raw(`${product.id}.description`)}</p>
        {flavors.length > 0 && <section className="product-flavors" aria-labelledby="flavors-title">
          <div className="product-flavors-head"><h2 id="flavors-title">{t('flavorsTitle')}</h2><span>{t('flavorCount', {count: flavors.length})}</span></div>
          {/* With what is in each flavour the list reads like a patisserie menu; without it, a row of medallions. */}
          <ul className={flavors.some(flavor => flavor.note) ? 'flavor-cards flavor-menu' : 'flavor-cards'} style={{'--cols': flavors.length <= 8 ? flavors.length : Math.ceil(flavors.length / 2), '--phone-cols': flavors.length <= 4 ? flavors.length : [5, 6, 9].includes(flavors.length) ? 3 : 4} as CSSProperties}>{flavors.map(flavor => <li key={flavor.key} className="flavor-card">
            <div className="flavor-card-photo" data-empty={flavor.image ? undefined : ''}>{flavor.image ? <Image src={productImageUrl(flavor.image)} alt="" fill sizes="(max-width: 599px) 22vw, 96px"/> : <span aria-hidden="true">✦</span>}</div>
            {flavor.note ? <div><h3>{flavor.name}</h3><p>{flavor.note}</p></div> : <h3>{flavor.name}</h3>}
          </li>)}</ul>
        </section>}
        {measures && <dl className="product-measures" aria-label={fx('measures')}>
          {facts.weight && <div><FactIcon name="weight"/><dt>{fx('weight')}</dt><dd>{formatWeight(facts.weight, locale)}</dd></div>}
          {facts.pieces && <div><FactIcon name="pieces"/><dt>{fx('pieces')}</dt><dd>{pieceWeight(facts) ? fx('piecesValue', {count: facts.pieces, weight: formatWeight(pieceWeight(facts)!, locale)}) : fx('piecesCount', {count: facts.pieces})}</dd></div>}
          {facts.boxWeight && <div><FactIcon name="boxWeight"/><dt>{fx('boxWeight')}</dt><dd>{formatWeight(facts.boxWeight, locale)}</dd></div>}
          {facts.size && <div><FactIcon name="size"/><dt>{fx('size')}</dt><dd>{formatSize(facts.size, locale)}</dd></div>}
        </dl>}
        {details ? <>{!measures && details.specs.length > 0 && <dl className="product-specs">{details.specs.map(key => <div key={key}><dt>{c.raw(key)}</dt><dd>{c.raw(`${key}Value`)}</dd></div>)}</dl>}{details.seasonalNote && <p className="product-description">{c.raw('seasonalNote')}</p>}{details.candleNote && <p className="candle-note">{c.raw('candleNote')}</p>}</> : <p className="product-facts">✧ {t('handmade')} <span>·</span> {t('personalize')}</p>}
        <Suspense fallback={<ProductOptions product={product} sets={sets} addons={addons} note={deliveryNote}/>}><ProductOptionsFromUrl product={product} sets={sets} addons={addons} note={deliveryNote}/></Suspense>
        <div className="product-accordions">
          {!standard && !details && <details open><InfoSummary icon={<Icon name="gift"/>} title={t('contents')}/><p>{p.raw(`${product.id}.summary`)}. {t('inBox')}</p>{product.size && <p>{t('size')}: {t(product.size)}</p>}</details>}
          {facts.allergens || storage
            ? <details><InfoSummary icon={<Icon name="label"/>} title={fx('title')} hint={allergenHint}/>
              <div className="product-facts">
                {facts.allergens && (facts.allergens.contains.length || facts.allergens.traces.length
                  ? <>{facts.allergens.contains.length > 0 && <div className="product-allergens"><strong>{fx('contains')}</strong><ul>{facts.allergens.contains.map(x => <li key={x}><FactIcon name={x}/>{al(`${x}.name`)}</li>)}</ul></div>}
                    {facts.allergens.traces.length > 0 && <div className="product-allergens" data-level="traces"><strong>{fx('traces')}</strong><ul>{facts.allergens.traces.map(x => <li key={x}><FactIcon name={x}/>{al(`${x}.name`)}</li>)}</ul></div>}</>
                  : <p>{fx('none')}</p>)}
                {facts.allergens && flavorAllergens.length > 0 && <div className="flavor-allergens"><strong>{fx('byFlavour')}</strong>
                  <ul>{product.flavors!.map((flavor, index) => <li key={index}><span>{flavorName(flavor, locale)}</span><span>{flavor.allergens.length ? list.format(flavor.allergens.map(x => al(`${x}.name`))) : fx('hintNone')}</span></li>)}</ul></div>}
                {!facts.allergens && <p>{details ? c.raw('allergenNote') : t('careText')}</p>}
                {storage && <p className="product-storage"><FactIcon name="storage"/><span><strong>{fx('storage')}</strong> {storage}</span></p>}
                {facts.allergens && <p className="product-facts-note">{fx('note')}</p>}
              </div>
            </details>
            : <details><InfoSummary icon={<Icon name="label"/>} title={details && c.has('careTitle') ? c.raw('careTitle') : t('care')}/><p>{details ? c.raw('allergenNote') : t('careText')}</p></details>}
          <details><InfoSummary icon={<Icon name="courier"/>} title={t('delivery')} hint={t('deliveryHint')}/><p>{t('deliveryText')}</p></details>
        </div>
        <ProductAssurances/>
      </div>
    </div>
    <ProductReviews productId={product.id} locale={locale}/>
    <ProductFaq name={name} locale={locale} deadline={deadline} areas={areas} flavors={flavors.map(flavor => flavor.name)} allergens={facts.allergens} storage={storage}/>
    {recommendations.length > 0 && <section className="section"><div className="section-heading"><h2>{t('crossSellTitle')}</h2></div><ProductGrid className="related-grid">{recommendations.map(item => <ProductCard key={item.id} product={item}/>)}</ProductGrid></section>}
    <RecentlyViewed productId={product.id}/>
    {!hours.sales_live&&<p className="preview-note">{t('preview')}</p>}
    {related.length > 0 && <section className="section"><div className="section-heading"><h2>{t('related')}</h2></div><ProductGrid className="related-grid">{related.map(p => <ProductCard key={p.id} product={p}/>)}</ProductGrid></section>}
    {siteUrl && <JsonLd data={productJsonLd}/>}
    <BreadcrumbJsonLd locale={locale} items={[{name: n('home'), page: '/'}, {name: t('collection'), page: '/koleksiyonlar'}, {name, page: code => productHref(product, code)}]}/>
  </main>;
}
