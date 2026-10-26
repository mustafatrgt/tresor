import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {money, type Product} from '@/lib/catalog';
import {Icon} from '@/components/ui';
export function ProductCard({product, headingLevel = 'h3'}: {product: Product; headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const t = useTranslations('Products'); const o = useTranslations('Occasions'); const s = useTranslations('Shop'); const locale = useLocale();
  return <article className="product-card"><Link href={`/urun/${product.slug}`} className="product-image" aria-label={t(`${product.id}.name`)}><Image src={`/images/${product.image}`} alt={t(`${product.id}.name`)} fill sizes="(max-width: 600px) 90vw, (max-width: 1000px) 45vw, 30vw"/><span className={`badge occasion-${product.occasion}`}>{o(product.occasion)}</span><span className="product-discover">{s('view')} <Icon name="arrow"/></span></Link><div className="product-title-row"><Heading><Link href={`/urun/${product.slug}`}>{t(`${product.id}.name`)}</Link></Heading><span>{money(product.price, locale)}</span></div><p>{t(`${product.id}.summary`)}</p></article>;
}
