import {ProductCardGallery} from './product-card-gallery';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import type {Product} from '@/lib/catalog';
import {FavoriteButton} from './favorites-provider';
import {PriceTag,ProductBadges} from './merch';
import {ArchOrnament} from './arch-ornament';
/**
 * One bay of the stoa: the photo in an arched window between two columns, and its name and price on the podium
 * they stand on. Every product is personalised before it goes in the bag, so the card only leads to its page.
 */
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const locale = useLocale();
  const name = t.raw(`${product.id}.name`) as string;
  return <article className="product-card">
    {product.price !== null && <FavoriteButton productId={product.id} name={name}/>}
    <div className="product-card-window">
      <ArchOrnament/>
      <div className="product-card-media">
        <ProductCardGallery product={{slug:product.slug,slugEn:product.slugEn,image:product.image,gallery:product.gallery}} name={name}/>
      </div>
      <div className="product-card-body">
        <ProductBadges product={product} className="product-badges card-badges"/>
        <Heading className="product-card-name"><Link href={productHref(product, locale)}>{name}</Link></Heading>
        <span className="product-card-rule" aria-hidden="true"/>
        <PriceTag product={product} className="card-price"/>
      </div>
    </div>
  </article>;
}
