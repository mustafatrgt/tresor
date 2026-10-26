'use client';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {useState} from 'react';
import {Link} from '@/i18n/navigation';
import {money, type Product} from '@/lib/catalog';
import {useCart} from './cart-provider';
import {Icon} from '@/components/ui';
export function ProductGallery({product}: {product: Product}) {
 const [selected, setSelected] = useState<string>(product.gallery[0]); const t = useTranslations('Shop'); const p = useTranslations('Products');
 return <div className="gallery"><div className="gallery-main"><Image src={`/images/${selected}`} alt={p(`${product.id}.name`)} fill sizes="(max-width: 800px) 90vw, 55vw" preload/></div><div className="gallery-thumbnails">{product.gallery.map((image, i) => <button key={image} aria-label={t('gallery', {number: i + 1})} aria-pressed={selected === image} onClick={() => setSelected(image)}><Image src={`/images/${image}`} alt="" width={130} height={110}/></button>)}</div></div>;
}
export function ProductOptions({product}: {product: Product}) {
  const t = useTranslations('Shop'); const [message, setMessage] = useState(''); const [quantity, setQuantity] = useState(1); const [added, setAdded] = useState(false); const {add, ready} = useCart(); const locale = useLocale();
  return <div className="product-options"><label className="field"><span>{t('message')}</span><textarea rows={3} maxLength={120} value={message} onChange={e => {setMessage(e.target.value); setAdded(false);}} aria-describedby="message-hint"/><span className="field-hint" id="message-hint">{t('messageHint')} <span>{message.length}/120</span></span></label><div className="purchase-row"><label className="quantity-select"><span className="sr-only">{t('quantity')}</span><select value={quantity} onChange={e => setQuantity(Number(e.target.value))}>{Array.from({length: 20}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label><button disabled={!ready} className="button" onClick={() => {add({productId: product.id, quantity, message}); setAdded(true);}}>{t('add')} — {money(product.price * quantity, locale)}<Icon name="bag"/></button></div><div className="add-feedback" role="status">{added && <><span>{t('added')}</span><Link href="/sepet" className="text-link">{t('goCart')} →</Link></>}</div><Link className="text-link" href={`/kutunu-tasarla?occasion=${product.occasion}`}>{t('customize')}<Icon name="arrow"/></Link></div>;
}
