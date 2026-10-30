import {productImageUrl} from '@/lib/catalog';
import Image from 'next/image';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';
export function ProductVisual({image, name, sizes, preload = false}: {image: string | null; name: string; sizes: string; preload?: boolean}) {
  const t = useTranslations('Shop');
  return image ? <Image src={productImageUrl(image)} alt={name} fill sizes={sizes} preload={preload}/> : <div className="product-placeholder"><Icon name="gift"/><span className="placeholder-brand">Trésor</span><span>{name}</span><small>{t('photoPending')}</small></div>;
}
