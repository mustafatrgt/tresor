'use client';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {pickupDiscount,payableTotal} from '@/lib/delivery';
import {useDelivery} from './delivery-provider';
import {CartDeliveryAddress} from './cart-delivery-address';
import {useCart} from './cart-provider';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {cartTotal, couponDiscount, itemImage, itemPrice} from '@/lib/cart';
import {CouponField} from './coupon-field';
import {money, productImageUrl,type Product} from '@/lib/catalog';
import type {CartItem} from '@/types/shop';
import {Icon} from '@/components/ui';
export function CartThumbnail({item,catalogue,compact=false}:{item:CartItem;catalogue:readonly Product[];compact?:boolean}) {
 const image=itemImage(item,catalogue),t=useTranslations('Shop');
 return image?<Image src={productImageUrl(image)} alt="" fill sizes={compact?'64px':'(max-width: 600px) 100px, 140px'}/>:<span className="cart-photo-pending"><Icon name="gift"/><small className={compact?'sr-only':undefined}>{t('photoPending')}</small></span>;
}
export function ItemName({item}: {item: CartItem}) {const p = useTranslations('Products'); const b = useTranslations('Builder'); return item.config ? b('custom') : p.raw(`${item.productId}.name`);}
export function ItemDescription({item}: {item: CartItem}) {const {bag:products}=useCart();const b = useTranslations('Builder'); const o = useTranslations('Occasions'); const s = useTranslations('Shop'); const p = useTranslations('Products'); return item.config ? <>{o(item.config.occasion)} · {s(item.config.size)} · {b(item.config.color)}<br/>{item.config.contents.map(id => b(id)).join(' · ')}</> : products.some(product => product.id === item.productId) ? <>{item.occasion&&<>{o(item.occasion)} · </>}{p.raw(`${item.productId}.summary`)}</> : null;}
export function EmptyBag() {const t = useTranslations('Cart'); return <div className="empty-state"><Icon name="bag"/><h2>{t('emptyTitle')}</h2><p>{t('emptyText')}</p><Link href="/koleksiyonlar" className="button">{t('continue')}<Icon name="arrow"/></Link></div>;}
export function OrderSummary({checkout = false}: {checkout?: boolean}) {
 const {items,bag:catalogue,coupon} = useCart(); const {pickup}=useDelivery(); const pickupText=useTranslations('Pickup'); const subtotal=cartTotal(items,catalogue),discount=pickupDiscount(subtotal,pickup),couponCut=couponDiscount(coupon,subtotal,discount); const locale = useLocale(); const t = useTranslations('Cart'); const c = useTranslations('Coupon');
 return <aside className="order-summary"><h2>{t('summary')}</h2>{checkout && <div className="summary-items">{items.map(item => <div key={item.key}><span className="summary-thumbnail"><CartThumbnail item={item} catalogue={catalogue} compact/></span><span><ItemName item={item}/><small>× {item.quantity}</small></span><span>{money(itemPrice(item,catalogue) * item.quantity, locale)}</span></div>)}</div>}<dl><div><dt>{t('subtotal')}</dt><dd>{money(cartTotal(items,catalogue), locale)}</dd></div><div><dt>{t('shipping')}</dt><dd>{pickup?pickupText('pickup'):t('shippingPending')}</dd></div>{discount>0&&<div className="pickup-discount-row"><dt>{pickupText('discount')}</dt><dd>−{money(discount,locale)}</dd></div>}{couponCut>0&&coupon&&<div className="pickup-discount-row"><dt>{c('row',{code:coupon.code})}</dt><dd>−{money(couponCut,locale)}</dd></div>}</dl><CouponField subtotal={subtotal}/><div className="summary-total"><span>{pickup?pickupText('total'):t('total')}</span><strong>{money(payableTotal(subtotal,pickup)-couponCut, locale)}</strong></div>{!checkout && <Link href="/odeme" className="button">{t('checkout')}<Icon name="arrow"/></Link>}<p>{t('note')}</p></aside>;
}
export function CartView() {
 const {items, ready, update, remove,bag:products} = useCart(); const locale = useLocale(); const t = useTranslations('Cart'); const b = useTranslations('Builder'); const p = useTranslations('Products');
 if (!ready) return <div className="cart-loading" role="status">{t('load')}</div>;
 if (!items.length) return <EmptyBag/>;
 return <><p className="muted">{t('item', {count: items.reduce((n, i) => n + i.quantity, 0)})} · {t('saved')}</p><div className="checkout-layout"><div><CartDeliveryAddress/><div className="cart-items">{items.map(item => {const product = products.find(p => p.id === item.productId); return <article className="cart-item" key={item.key}><Link href={product ? (product.kind === 'addon' ? '/sepet' : productHref(product, locale)) : '/kutunu-tasarla'} className="cart-image" aria-label={item.config ? b("custom") : p.raw(`${item.productId}.name`)}><CartThumbnail item={item} catalogue={products}/></Link><div className="cart-item-details"><h2><ItemName item={item}/></h2><p><ItemDescription item={item}/></p>{item.message && <blockquote>“{item.message}”</blockquote>}<button className="text-link remove-button" onClick={() => remove(item.key)}>{t('remove')}</button></div><div className="cart-item-actions"><strong className="cart-line-price">{money(itemPrice(item,products) * item.quantity, locale)}</strong><div className="quantity-control"><button aria-label={t('decrease')} disabled={item.quantity <= 1} onClick={() => update(item.key, item.quantity - 1)}>−</button><span aria-live="polite">{item.quantity}</span><button aria-label={t('increase')} disabled={item.quantity >= 20} onClick={() => update(item.key, item.quantity + 1)}>+</button></div></div></article>;})}</div><Link href="/koleksiyonlar" className="text-link continue-link">← {t('continue')}</Link></div><OrderSummary/></div></>;
}
