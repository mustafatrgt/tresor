import Image from 'next/image';
import {getLocale, getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {money, productImageUrl, type Product} from '@/lib/catalog';
import {setCartId, setSaving, type ProductSet} from '@/lib/sets';
import {Icon} from '@/components/ui';

/** Home-page row of featured sets: a box with its add-ons for one lower price. */
export async function SetShowcase({sets, bag}: {sets: readonly ProductSet[]; bag: readonly Product[]}) {
  const featured = sets.filter(set => set.featured && !set.soldOut).slice(0, 6);
  if (!featured.length) return null;
  const t = await getTranslations('Sets'), p = await getTranslations('Products'), locale = await getLocale();
  return <section className="section container set-showcase" aria-labelledby="sets-title">
    <div className="section-heading"><div><span className="eyebrow">{t('eyebrow')}</span><h2 id="sets-title">{t('title')}</h2></div><p className="set-showcase-intro">{t('intro')}</p></div>
    <ul className="set-grid">{featured.map(set => {
      const main = bag.find(product => product.id === set.productId), saving = setSaving(set, bag);
      if (!main) return null;
      const parts = set.items.map(item => bag.find(product => product.id === item.addonId)).filter((x): x is Product => Boolean(x));
      return <li key={set.id} className="set-card">
        <Link href={{...productHref(main, locale), query: {set: set.id}}} className="set-card-link">
          <span className="set-card-visual">
            {main.image ? <Image src={productImageUrl(main.image)} alt="" fill sizes="(max-width: 700px) 90vw, 30vw"/> : <Icon name="gift"/>}
            {saving && <span className="set-card-saving">{t('saving', {percent: saving.percent})}</span>}
            <span className="set-card-parts" aria-hidden="true">{parts.slice(0, 4).map(part => <span key={part.id}>{part.image ? <Image src={productImageUrl(part.image)} alt="" fill sizes="48px"/> : <Icon name="gift"/>}</span>)}</span>
          </span>
          <span className="set-card-copy">
            <strong>{p.raw(`${setCartId(set.id)}.name`)}</strong>
            <small>{p.raw(`${setCartId(set.id)}.summary`)}</small>
            <span className="set-card-price">{saving && <s>{money(saving.parts, locale)}</s>}<b>{money(set.price, locale)}</b></span>
            <span className="set-card-cta">{t('view')}<Icon name="arrow"/></span>
          </span>
        </Link>
      </li>;
    })}</ul>
  </section>;
}
