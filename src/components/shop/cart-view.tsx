'use client';
import {CartPhotos} from './cart-photos';
import {CartEditor} from './cart-editor';
import {BulkOrder} from './bulk-order';
import {remainingBoxes} from '@/lib/box-limits';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {pickupDiscount,payableTotal} from '@/lib/delivery';
import {ShippingAmount} from './shipping-amount';
import {useDelivery} from './delivery-provider';
import {CartDeliveryAddress} from './cart-delivery-address';
import {useCart} from './cart-provider';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {cartTotal, couponDiscount, itemImage, itemPrice} from '@/lib/cart';
import {CouponField} from './coupon-field';
import {QuantityStepper} from './quantity-stepper';
import {money, productImageUrl,type Product} from '@/lib/catalog';
import type {CartItem} from '@/types/shop';
import {Icon} from '@/components/ui';
import {Money} from './merch';
export function CartThumbnail({item,catalogue,compact=false}:{item:CartItem;catalogue:readonly Product[];compact?:boolean}) {
 const image=itemImage(item,catalogue),t=useTranslations('Shop');
 return image?<Image src={productImageUrl(image)} alt="" fill sizes={compact?'64px':'(max-width: 600px) 100px, 140px'}/>:<span className="cart-photo-pending"><Icon name="gift"/><small className={compact?'sr-only':undefined}>{t('photoPending')}</small></span>;
}
export function PhotoStatus({photoKey}:{photoKey:string}){
 const {photoStatus,continueWithoutPhotos}=useCart();
 const tr=useLocale()==='tr';
 if(photoStatus[photoKey]===undefined)return <p role="status">{tr?'Fotoğraflar kontrol ediliyor…':'Checking photos…'}</p>;
 const count=photoStatus[photoKey];
 if(!count)return <div>
   <p role="alert">{tr?'Fotoğraflar bulunamadı. İlk sekme açıksa orada sayfayı yenileyin. Fotoğrafsız devam etmek isterseniz hediye notunuz korunur.':'Photos unavailable. Refresh the original tab if open, or continue without photos and keep your gift note.'}</p>
   <button className="text-link" type="button" onClick={()=>continueWithoutPhotos(photoKey)}>{tr?'Fotoğrafsız devam etmeyi onaylıyorum':'Confirm without photos'}</button>
 </div>;
 return <><CartPhotos photoKey={photoKey}/><p>{tr?'Kutu başına '+count+' fotoğraf':count+(count===1?' photo':' photos')+' per box'}</p></>;
}
export function ItemName({item}: {item: CartItem}) {const p = useTranslations('Products'); return p.raw(`${item.productId}.name`);}
export function ItemDescription({item}: {item: CartItem}) {const {bag:products}=useCart();const o = useTranslations('Occasions'); const p = useTranslations('Products'); return products.some(product => product.id === item.productId) ? <>{item.occasion&&<>{o(item.occasion)} · </>}{p.raw(`${item.productId}.summary`)}</> : null;}
export function EmptyBag() {const t = useTranslations('Cart'); return <div className="empty-state"><Icon name="bag"/><h2>{t('emptyTitle')}</h2><p>{t('emptyText')}</p><Link href="/koleksiyonlar" className="button">{t('continue')}<Icon name="arrow"/></Link></div>;}
export function OrderSummary({checkout = false}: {checkout?: boolean}) {
 const {overLimit,photosReady,live,items,bag:catalogue,coupon} = useCart(); const {pickup,discount:pickupAmount,fee}=useDelivery(); const pickupText=useTranslations('Pickup'); const subtotal=cartTotal(items,catalogue),discount=pickupDiscount(subtotal,pickup,pickupAmount),couponCut=couponDiscount(coupon,subtotal,discount); const locale = useLocale(); const t = useTranslations('Cart'); const c = useTranslations('Coupon');
 return <aside className="order-summary"><h2>{t('summary')}</h2>{checkout && <div className="summary-items">{items.map(item => <div key={item.key}><span className="summary-thumbnail"><CartThumbnail item={item} catalogue={catalogue} compact/></span><span><ItemName item={item}/><small>× {item.quantity}</small>{item.photoKey&&<CartPhotos photoKey={item.photoKey}/>}</span><span>{money(itemPrice(item,catalogue) * item.quantity, locale)}</span></div>)}</div>}<dl><div><dt>{t('subtotal')}</dt><dd>{money(cartTotal(items,catalogue), locale)}</dd></div><div><dt>{t('shipping')}</dt><dd><ShippingAmount pickupLabel={pickupText('pickup')}/></dd></div>{discount>0&&<div className="pickup-discount-row"><dt>{pickupText('discount')}</dt><dd>−{money(discount,locale)}</dd></div>}{couponCut>0&&coupon&&<div className="pickup-discount-row"><dt>{c('row',{code:coupon.code})}</dt><dd>−{money(couponCut,locale)}</dd></div>}</dl><CouponField subtotal={subtotal}/><div className="summary-total"><span>{pickup?pickupText('total'):t('total')}</span><strong><Money cents={payableTotal(subtotal,pickup,pickupAmount)-couponCut+fee} locale={locale}/></strong></div>{!checkout && !overLimit && photosReady && !items.some(i=>catalogue.some(p=>p.id===i.productId&&p.soldOut)) && <Link href="/odeme"  className="button button-block"><Icon name="lock"/><span>{t('checkout')}</span><Icon name="arrow"/></Link>}{!live&&<p>{t('note')}</p>}</aside>;
}
export function CartView() {
 const {items, ready, update, remove,bag:products} = useCart(); const locale = useLocale(); const t = useTranslations('Cart'); const p = useTranslations('Products');
 if (!ready) return <div className="cart-loading" role="status">{t('load')}</div>;
 if (!items.length) return <EmptyBag/>;
 return <><p className="muted">{t('item', {count: items.reduce((n, i) => n + i.quantity, 0)})} · {t('saved')}</p><div className="checkout-layout"><div><CartDeliveryAddress/><div className="cart-items">{items.map(item => {const product = products.find(p => p.id === item.productId); return <article className="cart-item" key={item.key}><Link href={product ? (product.kind === 'addon' ? '/sepet' : productHref(product, locale)) : '/koleksiyonlar'} className="cart-image" aria-label={p.raw(`${item.productId}.name`)}><CartThumbnail item={item} catalogue={products}/></Link><div className="cart-item-details"><h2><ItemName item={item}/></h2>{product?.soldOut&&<p role="alert">{locale==='tr'?'Geçici olarak tükendi. Devam etmek için sepetten çıkarın.':'Sold out. Remove to continue.'}</p>}<p><ItemDescription item={item}/></p>
  <strong className="cart-line-price"><Money cents={itemPrice(item,products) * item.quantity} locale={locale}/></strong>
 </div>
 <div className="cart-personalization">
  {item.message && <blockquote>“{item.message}”</blockquote>}
  {item.photoKey&&<PhotoStatus photoKey={item.photoKey}/>}
  <CartEditor item={item}/>
  {remainingBoxes(item.productId,items,products)===0&&<BulkOrder remaining={0}/>}
 </div>
 <div className="cart-item-actions">
  <QuantityStepper max={remainingBoxes(item.productId,items,products,item.key)} value={item.quantity} onChange={quantity=>update(item.key,quantity)}/>
  <button type="button" className="remove-button" onClick={() => remove(item.key)}><Icon name="trash"/><span>{t('remove')}</span></button>
 </div></article>;})}</div><Link href="/koleksiyonlar" className="text-link continue-link">← {t('continue')}</Link></div><OrderSummary/></div></>;
}
