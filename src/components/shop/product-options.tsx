'use client';
import {validStreet} from '@/lib/delivery';
import {productImageUrl} from '@/lib/catalog';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {useState} from 'react';
import {Link} from '@/i18n/navigation';
import {money, type Product} from '@/lib/catalog';
import {DeliverySelector} from './delivery-selector';
import {useDelivery} from './delivery-provider';
import {useCart} from './cart-provider';
import {ProductVisual} from './product-visual';
import {Icon} from '@/components/ui';
export function ProductGallery({product}: {product: Product}) {
 const [selected, setSelected] = useState<string | null>(product.gallery[0] ?? product.image); const t = useTranslations('Shop'); const p = useTranslations('Products');
 const aspectRatio = product.galleryAspectRatio;
 return <div className="gallery"><div className={`gallery-main${product.galleryFit === 'backdrop' ? ' gallery-backdrop' : ''}`} style={aspectRatio ? {aspectRatio} : undefined}>{product.galleryFit === 'backdrop' && selected && <div className="gallery-background" aria-hidden="true" style={{backgroundImage: `url(${productImageUrl(selected)})`}}/>}<ProductVisual image={selected} name={p.raw(`${product.id}.name`)} sizes="(max-width: 800px) 90vw, 55vw" preload/></div>{product.gallery.length > 1 && <div className="gallery-thumbnails">{product.gallery.map((image, i) => <button key={image} aria-label={t('gallery', {number: i + 1})} aria-pressed={selected === image} onClick={() => setSelected(image)}><Image src={productImageUrl(image)} alt="" width={130} height={110}/></button>)}</div>}</div>;
}
export function ProductOptions({product}: {product: Product}) {
  const delivery=useDelivery(); const t = useTranslations('Shop'); const [message, setMessage] = useState(''); const [quantity, setQuantity] = useState(1); const [added, setAdded] = useState(false); const {add, ready} = useCart(); const locale = useLocale();
  return <div className="product-options"><DeliverySelector/><label className="field"><span>{t('message')}</span><textarea rows={3} maxLength={120} value={message} onChange={e => {setMessage(e.target.value); setAdded(false);}} aria-describedby="message-hint"/><span className="field-hint" id="message-hint">{t('messageHint')} <span>{message.length}/120</span></span></label><div className="purchase-row"><label className="quantity-select"><span className="sr-only">{t('quantity')}</span><select value={quantity} onChange={e => setQuantity(Number(e.target.value))}>{Array.from({length: 20}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label><button disabled={!ready || !delivery.ready || !delivery.area || !validStreet(delivery.address.street) || product.price === null} className="button" onClick={() => {if (product.price === null || !delivery.area || !validStreet(delivery.address.street)) return; add({productId: product.id, quantity, message}); setAdded(true);}}>{product.price === null ? t('pricePending') : `${t('add')} — ${money(product.price * quantity, locale)}`}<Icon name="bag"/></button></div><div className="add-feedback" role="status">{added && <><span>{t('added')}</span><Link href="/sepet" className="text-link">{t('goCart')} →</Link></>}</div>{product.kind === 'gift' && !product.details && <Link className="text-link" href={`/kutunu-tasarla?occasion=${product.occasion}`}>{t('customize')}<Icon name="arrow"/></Link>}</div>;
}
