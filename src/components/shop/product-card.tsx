import {QuickPersonalize} from './quick-view';
import {boxKind} from './box-kind';
import {ProductCardGallery} from './product-card-gallery';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import type {Product} from '@/lib/catalog';
import {FavoriteButton} from './favorites-provider';
import {PriceTag,ProductBadges} from './merch';
import {ArchOrnament,StoaColumn} from './arch-ornament';
import {CardDeliveryBadge} from './same-day-countdown';
/**
 * One bay of the arcade: the photo in an arched window, and its name and price on the podium under it; the
 * first and last card of a row also carry the row's end columns. The image and name keep their product links.
 */
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const locale = useLocale();
  const name = t.raw(`${product.id}.name`) as string;
  return <article className="product-card">
    {product.price !== null && <FavoriteButton productId={product.id} name={name}/>}
    <div className="product-card-window">
      <ArchOrnament/>
      <StoaColumn side="start"/>
      <StoaColumn side="end"/>
      <div className="product-card-media">
        <ProductCardGallery product={{slug:product.slug,slugEn:product.slugEn,image:product.image,gallery:product.gallery}} name={name}/>
        {!product.soldOut && product.price !== null && <CardDeliveryBadge/>}
      </div>
      <div className="product-card-body">
        <ProductBadges product={product} className="product-badges card-badges"/>
        <Heading className="product-card-name"><Link href={productHref(product, locale)}>{name}</Link></Heading>
        <span className="product-card-rule" aria-hidden="true"/>
        <PriceTag product={product} className="card-price"/>
        {!product.soldOut && product.price!==null && boxKind(product.mainProductId??product.id) && <QuickPersonalize id={product.id} name={name}/>}
        {product.soldOut && <small>{locale==='tr'?'Geçici olarak tükendi':'Temporarily sold out'}</small>}
      </div>
    </div>
  </article>;
}
