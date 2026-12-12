'use client';
import {useEffect,useRef} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link,usePathname} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {cartTotal,itemPrice} from '@/lib/cart';
import {money} from '@/lib/catalog';
import {payableTotal,pickupDiscount} from '@/lib/delivery';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useDelivery} from './delivery-provider';
import {CartThumbnail,ItemDescription,ItemName} from './cart-view';

// Pages that already show the whole bag do not need the side panel.
export const fullBagPages=new Set(['/sepet','/odeme']);

/** Mini bag that slides in from the right; a native modal <dialog> handles focus, Escape and the backdrop. */
export function CartDrawer(){
 const {items,ready,update,remove,bag:catalogue,drawer,closeDrawer}=useCart(),{pickup}=useDelivery();
 const t=useTranslations('CartDrawer'),c=useTranslations('Cart'),pickupText=useTranslations('Pickup'),locale=useLocale(),pathname=usePathname();
 const dialog=useRef<HTMLDialogElement>(null);
 const open=drawer!=='closed'&&!fullBagPages.has(pathname);
 useEffect(()=>{
  const element=dialog.current;if(!element)return;
  if(open&&!element.open)element.showModal();else if(!open&&element.open)element.close();
 },[open]);
 const count=items.reduce((n,i)=>n+i.quantity,0),subtotal=cartTotal(items,catalogue),discount=pickupDiscount(subtotal,pickup);
 return <dialog ref={dialog} className="cart-drawer" aria-labelledby="cart-drawer-title" onClose={closeDrawer} onClick={event=>{if(event.target===event.currentTarget)closeDrawer();}}>
  <div className="cart-drawer-inner">
   <div className="cart-drawer-head"><h2 id="cart-drawer-title">{t('title')} <span>({count})</span></h2><button type="button" className="icon-button" onClick={closeDrawer} aria-label={t('close')}><Icon name="close"/></button></div>
   {!ready?<p className="cart-drawer-empty" role="status">{c('load')}</p>:!items.length?<div className="cart-drawer-empty"><Icon name="bag"/><h3>{c('emptyTitle')}</h3><p>{c('emptyText')}</p><Link href="/koleksiyonlar" className="button" onClick={closeDrawer}>{c('continue')}<Icon name="arrow"/></Link></div>:<>
    <ul className="cart-drawer-items">{items.map(item=>{const product=catalogue.find(p=>p.id===item.productId);return <li key={item.key} className="cart-drawer-item">
     <Link href={product?(product.kind==='addon'?'/sepet':productHref(product,locale)):'/kutunu-tasarla'} className="cart-drawer-thumb" onClick={closeDrawer} tabIndex={-1} aria-hidden="true"><CartThumbnail item={item} catalogue={catalogue} compact/></Link>
     <div className="cart-drawer-details">
      <div className="cart-drawer-line"><h3><Link href={product?(product.kind==='addon'?'/sepet':productHref(product,locale)):'/kutunu-tasarla'} onClick={closeDrawer}><ItemName item={item}/></Link></h3><strong>{money(itemPrice(item,catalogue)*item.quantity,locale)}</strong></div>
      <p><ItemDescription item={item}/></p>
      {item.message&&<blockquote>“{item.message}”</blockquote>}
      <div className="cart-drawer-actions"><div className="quantity-control"><button type="button" aria-label={c('decrease')} disabled={item.quantity<=1} onClick={()=>update(item.key,item.quantity-1)}>−</button><span aria-live="polite">{item.quantity}</span><button type="button" aria-label={c('increase')} disabled={item.quantity>=20} onClick={()=>update(item.key,item.quantity+1)}>+</button></div><button type="button" className="text-link remove-button" onClick={()=>remove(item.key)}>{c('remove')}</button></div>
     </div>
    </li>;})}</ul>
    <div className="cart-drawer-foot">
     <dl><div><dt>{c('subtotal')}</dt><dd>{money(subtotal,locale)}</dd></div>{discount>0&&<div><dt>{pickupText('discount')}</dt><dd>−{money(discount,locale)}</dd></div>}<div className="cart-drawer-total"><dt>{pickup?pickupText('total'):c('total')}</dt><dd>{money(payableTotal(subtotal,pickup),locale)}</dd></div></dl>
     <p>{pickup?pickupText('pickup'):c('shippingPending')}</p>
     <Link href="/odeme" className="button" onClick={closeDrawer}>{c('checkout')}<Icon name="arrow"/></Link>
     <Link href="/sepet" className="button button-outline" onClick={closeDrawer}>{t('viewCart')}</Link>
    </div>
   </>}
  </div>
 </dialog>;
}
