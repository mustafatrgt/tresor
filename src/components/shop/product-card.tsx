import {ProductCardGallery} from './product-card-gallery';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import type {Product} from '@/lib/catalog';
import {FavoriteButton} from './favorites-provider';
import {CardActions,QuickViewButton} from './card-actions';
import {ProductBadges} from './merch';
/** One arched window of the colonnade: the photo and the label read as a single pane, with no rule between them. */
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const o = useTranslations('Occasions'); const locale = useLocale();
  const name = t.raw(`${product.id}.name`) as string;
  return <article className="product-card">
    {product.price !== null && <FavoriteButton productId={product.id} name={name}/>}
    <div className="product-card-window">
      <div className="product-card-media">
        <ProductCardGallery product={{slug:product.slug,slugEn:product.slugEn,image:product.image,gallery:product.gallery}} name={name}/>
        <QuickViewButton productId={product.id} name={name}/>
      </div>
      <div className="product-card-body">
        <div className="product-card-flags">
          {product.occasion && <span className="product-card-occasion">{o(product.occasion)}</span>}
          <ProductBadges product={product} className="card-flags"/>
        </div>
        <Heading className="product-card-name"><Link href={productHref(product, locale)}>{name}</Link></Heading>
        <p className="product-card-summary">{t.raw(`${product.id}.summary`)}</p>
        <CardActions product={{id:product.id,price:product.price,compareAtPrice:product.compareAtPrice}} name={name}/>
      </div>
    </div>
  </article>;
}
