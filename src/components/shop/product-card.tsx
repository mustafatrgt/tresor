import {QuickAdd} from './quick-add';
import {ProductVisual} from './product-visual';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {money, type Product} from '@/lib/catalog';
import {Icon} from '@/components/ui';
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const o = useTranslations('Occasions'); const s = useTranslations('Shop'); const locale = useLocale();
  return <article className="product-card"><Link href={`/urun/${product.slug}`} className="product-image" aria-label={t.raw(`${product.id}.name`)}><ProductVisual image={product.image} name={t.raw(`${product.id}.name`)} sizes="(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 30vw"/><span className={`badge ${product.occasion ? `occasion-${product.occasion}` : 'standard-badge'}`}>{product.occasion ? o(product.occasion) : s(product.kind === 'standard' ? 'standardProducts' : 'collection')}</span><span className="product-discover">{s('view')} <Icon name="arrow"/></span></Link><div className="product-title-row"><Heading><Link href={`/urun/${product.slug}`}>{t.raw(`${product.id}.name`)}</Link></Heading><span>{product.price === null ? s('pricePending') : money(product.price, locale)}</span></div><p>{t.raw(`${product.id}.summary`)}</p><QuickAdd product={product}/></article>;
}
