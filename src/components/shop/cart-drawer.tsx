'use client';
import {CartEditor} from './cart-editor';
import {BulkOrder} from './bulk-order';
import {remainingBoxes} from '@/lib/box-limits';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link,usePathname} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {cartTotal,couponDiscount,itemPrice} from '@/lib/cart';
import {money} from '@/lib/catalog';
import {payableTotal,pickupDiscount} from '@/lib/delivery';
import {ShippingAmount} from './shipping-amount';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useDelivery} from './delivery-provider';
import {PhotoStatus,CartThumbnail,ItemDescription,ItemName} from './cart-view';
import {FulfillmentChoice} from './fulfillment-choice';
import {QuantityStepper} from './quantity-stepper';
import {Money} from './merch';

// Pages that already show the whole bag do not need the side panel.
export const fullBagPages=new Set(['/sepet','/odeme']);
const leaveMs=260;

/** Minutes past midnight in Istanbul, refreshed every 30 seconds; null on the server so the markup matches. */
function subscribeMinute(callback:()=>void){const timer=window.setInterval(callback,30000);return()=>window.clearInterval(timer);}
function istanbulMinutes(){const [h,m]=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).split(':').map(Number);return h*60+m;}
function useIstanbulMinutes(){return useSyncExternalStore(subscribeMinute,istanbulMinutes,()=>null);}

/** "Order within 2 h 14 min for same-day delivery", or that today's same-day delivery has closed. */
function SameDayStrip({deadline}:{deadline:string}){
 const t=useTranslations('CartDrawer'),now=useIstanbulMinutes();
 if(now===null)return null;
 const [h,m]=deadline.split(':').map(Number),left=h*60+m-now;
 if(left<=0)return <p className="drawer-strip" data-tone="closed"><Icon name="clock"/><span>{t('sameDayClosed')}</span></p>;
 const time=left>=60?t('hours',{hours:Math.floor(left/60),minutes:left%60}):t('minutes',{minutes:left});
 return <p className="drawer-strip" role="status"><Icon name="clock"/><span>{t.rich('sameDayLeft',{time,strong:chunks=><strong>{chunks}</strong>})}</span></p>;
}

/** Mini bag that slides in from the right; a native modal <dialog> handles focus, Escape and the backdrop. */
export function CartDrawer({deadline}:{deadline:string|null}){
 const {overLimit,photosReady,items,ready,update,remove,bag:catalogue,coupon,drawer,closeDrawer}=useCart(),{pickup,discount:pickupAmount,fee}=useDelivery();
 const t=useTranslations('CartDrawer'),c=useTranslations('Cart'),pickupText=useTranslations('Pickup'),couponText=useTranslations('Coupon'),nav=useTranslations('Nav'),locale=useLocale(),pathname=usePathname();
 const dialog=useRef<HTMLDialogElement>(null);
 const [leaving,setLeaving]=useState<string[]>([]);
 const open=drawer!=='closed'&&!fullBagPages.has(pathname);
 useEffect(()=>{
  const element=dialog.current;if(!element)return;
  if(open&&!element.open)element.showModal();else if(!open&&element.open)element.close();
 },[open]);
 // A removed line folds away first, then leaves the bag.
 const drop=(key:string,row:HTMLElement|null)=>{
  if(!row||window.matchMedia('(prefers-reduced-motion: reduce)').matches){remove(key);return;}
  row.style.setProperty('--row-height',`${row.offsetHeight}px`);
  setLeaving(old=>[...old,key]);
  window.setTimeout(()=>{remove(key);setLeaving(old=>old.filter(k=>k!==key));},leaveMs);
 };
 const count=items.reduce((n,i)=>n+i.quantity,0),subtotal=cartTotal(items,catalogue),discount=pickupDiscount(subtotal,pickup,pickupAmount),couponCut=couponDiscount(coupon,subtotal,discount);
 const total=payableTotal(subtotal,pickup,pickupAmount)-couponCut+fee;
 const href=(id:string)=>{const product=catalogue.find(p=>p.id===id);return product?(product.kind==='addon'?'/sepet':productHref(product,locale)):'/koleksiyonlar';};
 return <dialog ref={dialog} className="cart-drawer" aria-labelledby="cart-drawer-title" onClose={event=>{if(event.target===event.currentTarget)closeDrawer()}} onClick={event=>{if(event.target===event.currentTarget)closeDrawer();}}>
  <div className="cart-drawer-inner">
   <header className="cart-drawer-head">
    <h2 id="cart-drawer-title">{t('title')}{count>0&&<span key={count} className="drawer-count">{t('count',{count})}</span>}</h2>
    <button type="button" className="round-button" onClick={closeDrawer} aria-label={t('close')}><Icon name="close"/></button>
   </header>
   {!ready?<p className="cart-drawer-empty" role="status">{c('load')}</p>:!items.length?<div className="cart-drawer-empty">
    <span className="drawer-empty-mark" aria-hidden="true"><Icon name="bag"/></span>
    <h3>{c('emptyTitle')}</h3><p>{c('emptyText')}</p>
    <Link href="/koleksiyonlar" className="button" onClick={closeDrawer}>{c('continue')}<Icon name="arrow"/></Link>
   </div>:<>
    <div className="drawer-delivery">
     <FulfillmentChoice/>
     {!pickup&&deadline&&<SameDayStrip deadline={deadline}/>}
    </div>
    <ul className="cart-drawer-items">{items.map((item,index)=>{const name=<ItemName item={item}/>;return <li key={item.key} className="cart-drawer-item" data-leaving={leaving.includes(item.key)?'':undefined} style={{'--i':index} as React.CSSProperties}>
     <Link href={href(item.productId)} className="cart-drawer-thumb" onClick={closeDrawer} tabIndex={-1} aria-hidden="true"><CartThumbnail item={item} catalogue={catalogue} compact/></Link>
     <div className="cart-drawer-details">
      <div className="cart-drawer-line"><h3><Link href={href(item.productId)} onClick={closeDrawer}>{name}</Link></h3><strong key={item.quantity} className="drawer-price"><Money cents={itemPrice(item,catalogue)*item.quantity} locale={locale}/></strong></div>
      <p><ItemDescription item={item}/></p>
      {remainingBoxes(item.productId,items,catalogue)===0&&<BulkOrder remaining={0}/>}<CartEditor item={item}/>{item.photoKey&&<PhotoStatus photoKey={item.photoKey}/>}
      {item.message&&<p className="drawer-note"><Icon name="gift"/><span>“{item.message}”</span></p>}
      <div className="cart-drawer-actions">
       <QuantityStepper max={remainingBoxes(item.productId,items,catalogue,item.key)} value={item.quantity} onChange={quantity=>update(item.key,quantity)}/>
       <button type="button" className="remove-button" onClick={event=>drop(item.key,event.currentTarget.closest('li'))}><Icon name="trash"/><span>{c('remove')}</span></button>
      </div>
     </div>
    </li>;})}</ul>
    <footer className="cart-drawer-foot">
     <dl>
      <div><dt>{c('subtotal')}</dt><dd>{money(subtotal,locale)}</dd></div>
      <div><dt>{c('shipping')}</dt><dd><ShippingAmount pickupLabel={t('shippingPickup')}/></dd></div>
      {discount>0&&<div className="drawer-saving"><dt>{pickupText('discount')}</dt><dd>−{money(discount,locale)}</dd></div>}
      {couponCut>0&&coupon&&<div className="drawer-saving"><dt>{couponText('row',{code:coupon.code})}</dt><dd>−{money(couponCut,locale)}</dd></div>}
      <div className="cart-drawer-total"><dt>{pickup||couponCut?pickupText('total'):c('total')}</dt><dd key={total}><Money cents={total} locale={locale}/></dd></div>
     </dl>
     {!overLimit&&photosReady&&<Link href="/odeme" className="button button-block" onClick={closeDrawer}><Icon name="lock"/><span>{c('checkout')}</span><Icon name="arrow"/></Link>}
     <div className="drawer-links"><Link href="/sepet" className="text-link" onClick={closeDrawer}>{t('viewCart')}</Link><button type="button" className="text-link" onClick={closeDrawer}>{t('continue')}</button></div>
     {!pickup&&<p className="drawer-assurance"><Icon name="scooter"/>{nav('tickerCourier')}</p>}
    </footer>
   </>}
  </div>
 </dialog>;
}
