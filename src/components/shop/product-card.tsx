import {ProductCardGallery} from './product-card-gallery';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import type {Product} from '@/lib/catalog';
import {FavoriteButton} from './favorites-provider';
import {CardActions,QuickViewButton} from './card-actions';
import {ProductBadges} from './merch';
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const o = useTranslations('Occasions');
  const name = t.raw(`${product.id}.name`) as string;
  return <article className="product-card">
    <div className="product-card-media">
      <ProductCardGallery product={{slug:product.slug,image:product.image,gallery:product.gallery}} name={name}/>
      <ProductBadges product={product} className="product-badges card-badges"/>
      <div className="card-icon-stack">{product.price !== null && <FavoriteButton productId={product.id} name={name}/>}<QuickViewButton productId={product.id} name={name}/></div>
    </div>
    <div className="product-card-body">
      {product.occasion && <p className="product-card-occasion">{o(product.occasion)}</p>}
      <Heading className="product-card-name"><Link href={`/urun/${product.slug}`}>{name}</Link></Heading>
      <p className="product-card-summary">{t.raw(`${product.id}.summary`)}</p>
      <CardActions product={{id:product.id,price:product.price,compareAtPrice:product.compareAtPrice}} name={name}/>
    </div>
  </article>;
}
