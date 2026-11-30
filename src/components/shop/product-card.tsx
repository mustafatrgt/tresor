import {QuickAdd} from './quick-add';
import {ProductCardGallery} from './product-card-gallery';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {money, type Product} from '@/lib/catalog';
export function ProductCard({product, headingLevel = 'h3', showQuickAdd = true}: {product: Product; headingLevel?: 'h2' | 'h3'; showQuickAdd?: boolean}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const s = useTranslations('Shop'); const locale = useLocale();
  return <article className={`product-card${showQuickAdd ? '' : ' product-card-showcase'}`}><ProductCardGallery product={{slug:product.slug,image:product.image,gallery:product.gallery}} name={t.raw(`${product.id}.name`)}/><div className="product-title-row"><Heading><Link href={`/urun/${product.slug}`}>{t.raw(`${product.id}.name`)}</Link></Heading><span>{product.price === null ? s('pricePending') : money(product.price, locale)}</span></div>{showQuickAdd&&<QuickAdd product={product}/>}</article>;
}
