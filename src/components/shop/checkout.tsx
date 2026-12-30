'use client';
import {useEffect, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {BulkOrder} from './bulk-order';
import {checkoutCrops} from '@/lib/palais-photos';
import {readPhotos} from '@/lib/cart-photos';
import {useCart} from './cart-provider';
import {EmptyBag, OrderSummary} from './cart-view';
import {Link} from '@/i18n/navigation';
import {cartTotal, couponDiscount} from '@/lib/cart';
import {money} from '@/lib/catalog';
import {payableTotal, pickupDiscount} from '@/lib/delivery';
import {localDate, validPhone, type TestReceipt} from '@/lib/checkout';
import {Divider, Icon} from '@/components/ui';
import {legalHref, legalPage} from '@/lib/legal-pages';
import {DeliverySelector} from './delivery-selector';
import {useDelivery} from './delivery-provider';
import {createTestOrder} from '@/app/[locale]/odeme/actions';
import type {CheckoutCustomer} from '@/lib/commerce/customer';
import {formatIban} from '@/lib/commerce/payment';
import type {BankAccount} from '@/lib/settings';
import {firstDeliveryDate, firstPickupDate, formatWindow, orderDeadline, pickupArrivalChoices, pickupOpenToday, windowKey, windowOpen, type DeliveryWindow} from '@/lib/commerce/delivery-windows';
import {orderSource} from '@/lib/order-source';

/** What checkout may offer. Payment methods are offered only in live sales mode. */
export type CheckoutPayment = {live:boolean; transfer: {accounts: BankAccount[]; hours: number; note: string} | null; cod: {note: string} | null; codSignIn?: boolean};

function BankList({accounts, reference, amount}: {accounts: BankAccount[]; reference?: string; amount?: string}) {
 const t = useTranslations('Checkout');
 const [copied, setCopied] = useState('');
 const copy = (value: string) => {navigator.clipboard?.writeText(value.replace(/\s/g, '')).then(() => {setCopied(value); setTimeout(() => setCopied(''), 1600);}).catch(() => {});};
 return <div className="bank-list">
  {amount && reference && <p className="bank-instruction">{t('transferInstruction', {amount, reference})}</p>}
  {accounts.map(account => <div key={account.iban} className="bank-account">
   <div><strong>{account.bank}</strong><span>{account.holder}</span><code>{formatIban(account.iban)}</code></div>
   <button type="button" className="text-link" onClick={() => copy(account.iban)}>{copied === account.iban ? t('copied') : t('copyIban')}</button>
  </div>)}
 </div>;
}
/** An optional, rough pickup arrival time; one that has passed for the shown day is dropped. */
function PickupArrival({date,now}:{date:string;now:number}) {
 const t=useTranslations('Pickup');
 const [value,setValue]=useState('');
 const choices=date?pickupArrivalChoices(date,new Date(now)):[];
 return <label className="field full-width"><span>{t('arrival')}</span><select name="arrival" value={choices.includes(value)?value:''} onChange={event=>setValue(event.currentTarget.value)} aria-describedby="arrival-hint"><option value="">{t('arrivalNone')}</option>{choices.map(time=><option key={time} value={time}>{time}</option>)}</select><small id="arrival-hint">{t('arrivalHint')}</small></label>;
}
export function Checkout({customer,payment,hours}:{customer:CheckoutCustomer;payment:CheckoutPayment;hours:{windows:DeliveryWindow[];cutoff:number}}) {
 const [date,setDate]=useState('');const [slot,setSlot]=useState('');
 // The clock the delivery windows are read against. The form only renders once the bag has loaded in the browser,
 // so this never reaches server-rendered markup. It ticks while the page stays open, so a window closes on screen
 // when it closes for orders, and today gives way to tomorrow once its last window has gone.
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const tick=()=>setNow(Date.now());const id=setInterval(tick,30000);const wake=()=>{if(!document.hidden)tick();};document.addEventListener('visibilitychange',wake);return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',wake);};},[]);
 const methods=[payment.transfer&&'transfer',payment.cod&&'cod'].filter((m):m is 'transfer'|'cod'=>Boolean(m));
 const [method,setMethod]=useState<'transfer'|'cod'|''>(methods[0]??'');
 const live=payment.live;
 const track=useTranslations('Tracking');
 const pickupText=useTranslations('Pickup');
 const delivery=useDelivery(),d=useTranslations('Delivery');
 const {overLimit,photoStatus,photosReady,items, ready, clear,bag:catalogue,coupon} = useCart(); const t = useTranslations('Checkout'); const c = useTranslations('Cart'); const locale = useLocale();
 const timed=!delivery.pickup&&hours.windows.length>0;
 // Store pickup has no slots: same-day orders are taken until 18:00, then pickup starts tomorrow.
 const firstDate=delivery.pickup?firstPickupDate(new Date(now)):timed?firstDeliveryDate(hours.windows,hours.cutoff,new Date(now)):localDate();
 // Deliveries open on the first day with an open window, and never show a day that has since closed.
 const shownDate=timed||delivery.pickup?(date&&date>=firstDate?date:firstDate):date;
 const pickupClosedToday=delivery.pickup&&!pickupOpenToday(new Date(now));
 const chosen=hours.windows.find(w=>windowKey(w)===slot);
 // A chosen window that has closed for the shown day is dropped, with a note saying so.
 const chosenOpen=Boolean(chosen&&shownDate&&windowOpen(chosen,shownDate,hours.cutoff,new Date(now)));
 const activeSlot=chosenOpen?slot:'',slotExpired=timed&&Boolean(chosen)&&!chosenOpen;
 // Points a customer past a closed window to the next one still open on the shown day.
 const openWindows=timed&&shownDate?hours.windows.filter(w=>windowOpen(w,shownDate,hours.cutoff,new Date(now))):hours.windows;
 const nextOpen=openWindows[0],someClosed=openWindows.length<hours.windows.length;
 // Today has no window left, so deliveries start tomorrow: say so rather than leave it to the date field.
 const todayGone=timed&&firstDate>localDate();
 const formRef=useRef<HTMLFormElement>(null); const attempt=useRef<{body:string;key:string}|null>(null);
 const [scenario, setScenario] = useState('approved'); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [receipt, setReceipt] = useState<TestReceipt | null>(null); const submitLock = useRef(false); const result = useRef<HTMLDivElement>(null);
 async function submit(event: React.FormEvent<HTMLFormElement>) {
   event.preventDefault(); if (submitLock.current) return; setError('');
   const data = new FormData(event.currentTarget);
   if(!delivery.complete){setError(!delivery.pickup&&delivery.quote.status==='tooFar'?d('tooFar'):!delivery.pickup&&delivery.quote.status==='missing'&&delivery.area?d('pinRequired'):d('required'));return;}
   data.set('fulfillment',delivery.pickup?'pickup':'delivery');
   if(delivery.area&&!delivery.pickup){if(delivery.location){data.set('lat',String(delivery.location.lat));data.set('lng',String(delivery.location.lng));}data.set('areaId',delivery.area.id);data.set('city',delivery.area.city);data.set('district',delivery.area.district);data.set('neighborhood',delivery.area.neighborhood);}
   if (!validPhone(String(data.get('phone')))) {setError(t('phoneError')); return;}
   if (String(data.get('date')) < localDate()) {setError(t('dateError')); return;}
   // Same-day pickup closes at 18:00: the page may have sat open past it.
   if(delivery.pickup&&String(data.get('date'))===localDate()&&!pickupOpenToday()){setNow(Date.now());setError(pickupText('closedToday'));return;}
   if(timed&&!activeSlot){setError(t('windowRequired'));return;}
   // The page may have sat open since the window was chosen: check the clock once more before sending.
   if(timed&&chosen&&!windowOpen(chosen,String(data.get('date')),hours.cutoff)){setNow(Date.now());setError(t('windowUnavailable'));return;}
   if(data.get('legalConsent')!=='on'){setError(t('legalConsentRequired'));return;}
   submitLock.current = true; setBusy(true);
   try {
    if (!live && scenario === 'declined') {setError(t('failed'));return;}
    if (live) {if (!method) {setError(t('chooseMethod'));return;} data.set('payment', method);}
    const subtotal=cartTotal(items,catalogue),cut=couponDiscount(coupon,subtotal,pickupDiscount(subtotal,delivery.pickup,delivery.discount));
    data.set('items',JSON.stringify(items));data.set('source',orderSource());data.set('coupon',cut>0&&coupon?coupon.code:'');data.set('expectedTotal',String(payableTotal(subtotal,delivery.pickup,delivery.discount)-cut+delivery.fee));
    const body=JSON.stringify([...data.entries()]);
    if(!attempt.current||attempt.current.body!==body) attempt.current={body,key:crypto.randomUUID()};
    data.set('key',attempt.current.key);
    let photoBytes=0;
    for(const {photoKey} of items){
     if(!photoKey)continue;
     const stored=await readPhotos(photoKey);
     const raw=stored?await checkoutCrops(stored):null;
     if(!raw){setError(locale==='tr'?'Fotoğraflara ulaşılamıyor. Sepete dönüp fotoğrafları kontrol edin.':'Check the photos in your cart.');return;}
     if((photoBytes+=raw.length)>3600000){setError(locale==='tr'?'Çok fazla fotoğraf var. Fotoğraflı kutuları ayrı siparişlere bölün.':'Split the photo boxes into separate orders.');return;}
     data.set(photoKey,raw);
    }
    const response=await createTestOrder(data);
    if(response.receipt) {setReceipt({...response.receipt,quantity:items.reduce((n,i)=>n+i.quantity,0)});clear();requestAnimationFrame(()=>result.current?.focus());}
    else setError(response.error??t('saveError'));
   } catch {setError(t('saveError'));}
   finally {setBusy(false);submitLock.current=false;}
 }
 if (!ready) return <p role="status">{c('load')}</p>;
 if (receipt) return <div className="receipt empty-state" ref={result} tabIndex={-1}><Icon name="gift"/><span className="eyebrow">{t(receipt.payment?'unavailableLive':'unavailable')}</span><h2>{t(receipt.payment?'successLive':'success')}</h2><p>{t(receipt.payment?'successTextLive':'successText')}</p><Divider/><dl><dt>{t(receipt.payment?'referenceLive':'reference')}</dt><dd>{receipt.reference}</dd>{receipt.trackingCode&&<><dt>{track('code')}</dt><dd className="tracking-receipt-code"><code>{receipt.trackingCode}</code></dd></>}<dt>{t(receipt.payment?'paidLive':'paid')}</dt><dd>{money(receipt.total, locale)}</dd>{receipt.payment&&<><dt>{t('methodLabel')}</dt><dd>{t(`method.${receipt.payment}`)}</dd></>}</dl>{receipt.payment==='transfer'&&payment.transfer&&<div className="receipt-transfer"><h3>{t('transferNext')}</h3><BankList accounts={payment.transfer.accounts} reference={receipt.reference} amount={money(receipt.total, locale)}/>{receipt.paymentDue&&<p className="field-hint">{t('transferDue',{date:new Intl.DateTimeFormat(locale==='tr'?'tr-TR':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'}).format(new Date(receipt.paymentDue))})}</p>}</div>}<p>{track('keepCode')}</p><Link href="/siparis-takibi" className="button">{track('title')}</Link>{customer&&<Link href="/hesabim" className="text-link">{t('myOrders')}</Link>}<Link href="/koleksiyonlar" className="button">{t('again')}<Icon name="arrow"/></Link></div>;
 if (!items.length) return <EmptyBag/>;
 if(overLimit)return <><BulkOrder remaining={0}/><Link href="/sepet" className="text-link">{t('back')}</Link></>;
 if(!photosReady){
  const missing=items.some(i=>i.photoKey&&photoStatus[i.photoKey]===0);
  return missing?<p role="alert">{locale==='tr'?'Kaydedilen fotoğraflar bulunamadı. Sepette fotoğrafsız devam etmeyi onaylayabilirsiniz.':'Photos are missing from your cart.'} <Link href="/sepet" className="text-link">{t('back')}</Link></p>:<p role="status">{c('load')}</p>;
 }
 if(items.some(i=>catalogue.some(p=>p.id===i.productId&&p.soldOut))) return <p role="alert">{locale==='tr'?'Sepetinizde tükenen ürün var.':'An item sold out.'} <Link href="/sepet" className="text-link">{t('back')}</Link></p>;
 return <><Link href="/sepet" className="text-link">← {t('back')}</Link>{!live&&<div className="test-banner"><Icon name="spark"/><div><strong>{t('unavailable')}</strong><p>{t('notice')}</p></div></div>}<div className="checkout-identity"><h2>{customer?t('memberTitle'):t('guestTitle')}</h2><p>{customer?t('memberText',{email:customer.email}):t('guestText')}</p>{!customer&&<Link href={{pathname:'/hesabim',query:{next:'checkout'}}} className="text-link">{t('loginOptional')} →</Link>}</div><div className="checkout-layout"><form ref={formRef} onSubmit={submit} className="checkout-form"><fieldset disabled={busy}><legend><span>01</span>{t('delivery')}</legend>{!delivery.pickup&&customer&&customer.addresses.length>0&&<label className="field"><span>{t('savedAddresses')}</span><select defaultValue="" onChange={e=>{const address=customer.addresses.find(a=>a.id===e.target.value);if(!formRef.current)return;const area=delivery.areas.find(a=>a.city===address?.city&&a.district===address?.district&&a.neighborhood===address?.neighborhood);if(area){delivery.choose({city:area.city,district:area.district,areaId:area.id});delivery.setAddress({street:address?.street??'',buildingNo:address?.building_no??'',floor:address?.floor??'',apartmentNo:address?.apartment_no??''},area.id);}else delivery.choose({city:delivery.areas[0]?.city??'',district:'',areaId:''});for(const [key,value] of Object.entries({name:address?.recipient??'',phone:address?.phone??'',})){const field=formRef.current.elements.namedItem(key);if(field instanceof HTMLInputElement||field instanceof HTMLTextAreaElement)field.value=value;}}}><option value="">{t('newAddress')}</option>{customer.addresses.map(a=><option key={a.id} value={a.id}>{a.recipient} · {a.district}, {a.street}</option>)}</select></label>}<DeliverySelector/><div className="form-grid"><label className="field"><span>{t('name')} *</span><input name="name" autoComplete="name" required minLength={2} maxLength={100}/></label><label className="field"><span>{t('phone')} *</span><input name="phone" type="tel" autoComplete="tel" required maxLength={24}/></label><label className="field full-width"><span>{t('email')} *</span><input name="email" defaultValue={customer?.email??''} readOnly={Boolean(customer)} type="email" autoComplete="email" required maxLength={150}/></label><label className="field full-width"><span>{delivery.pickup?pickupText('date'):t('date')} *</span><input name="date" type="date" min={firstDate} required aria-describedby="date-hint" value={shownDate} onChange={event=>setDate(event.currentTarget.value)}/><small id="date-hint">{delivery.pickup?(pickupClosedToday&&shownDate===firstDate?pickupText('closedToday'):pickupText('dateHint')):t('dateHint')}</small></label>{delivery.pickup&&<><PickupArrival date={shownDate} now={now}/><p className="pickup-notice full-width" role="note">{pickupText('readyNotice')}</p></>}{timed&&<fieldset className="window-picker full-width"><legend>{t('window')} *</legend><div>{hours.windows.map(w=>{const key=windowKey(w),open=!shownDate||windowOpen(w,shownDate,hours.cutoff,new Date(now));return <label key={key} className="window-option" data-closed={!open||undefined}><input type="radio" name="window" value={key} checked={activeSlot===key} disabled={!open} onChange={()=>setSlot(key)}/><span><Icon name="clock"/><strong>{formatWindow(w)}</strong>{!open&&<small>{nextOpen?t('windowClosedNext',{window:formatWindow(nextOpen)}):t('windowClosed')}</small>}</span></label>;})}</div>{slotExpired&&<p className="form-error" role="status">{t('windowExpired')}</p>}<small className="field-hint">{someClosed&&nextOpen?t('windowHintToday',{window:formatWindow(nextOpen),deadline:orderDeadline(nextOpen,hours.cutoff)}):todayGone&&shownDate===firstDate?t('windowHintTomorrow'):hours.cutoff>0?t('windowHint',{minutes:hours.cutoff}):t('windowHintNone')}</small></fieldset>}</div><label className="checkbox-field"><input type="checkbox" name="gift" defaultChecked/>{t('gift')}</label>{customer&&!delivery.pickup&&<label className="checkbox-field"><input type="checkbox" name="saveAddress"/>{t('saveAddress')}</label>}</fieldset><fieldset disabled={busy}><legend><span>02</span>{live?t('paymentMethod'):t('payment')}</legend>{live?<><p className="muted">{t('methodChoose')}</p><div className="payment-options">
<div className="payment-choice payment-method" data-disabled=""><span className="payment-radio" aria-hidden="true"/><span className="payment-text"><strong>{t('method.card')}</strong><small>{t('cardSoon')}</small></span><span className="payment-soon">{t('soon')}</span></div>
{payment.transfer&&<label className="payment-choice payment-method"><input type="radio" name="paymentMethod" value="transfer" checked={method==='transfer'} onChange={()=>setMethod('transfer')}/><span className="payment-text"><strong>{t('method.transfer')}</strong><small>{t('transferHint',{hours:payment.transfer.hours})}</small></span></label>}
{payment.transfer&&method==='transfer'&&<div className="payment-detail">{payment.transfer.note&&<p>{payment.transfer.note}</p>}<BankList accounts={payment.transfer.accounts}/></div>}
{payment.cod&&<label className="payment-choice payment-method"><input type="radio" name="paymentMethod" value="cod" checked={method==='cod'} onChange={()=>setMethod('cod')}/><span className="payment-text"><strong>{delivery.pickup?t('method.codPickup'):t('method.cod')}</strong><small>{delivery.pickup?t('codPickupHint'):t('codHint')}</small></span></label>}
{payment.cod&&method==='cod'&&payment.cod.note&&<div className="payment-detail"><p>{payment.cod.note}</p></div>}
{payment.codSignIn&&<p className="field-hint">{t('codSignInHint')} <Link href={{pathname:'/hesabim',query:{next:'checkout'}}} className="text-link">{t('codSignInLink')}</Link></p>}
</div></>:<><p className="muted">{t('methodHint')}</p><div className="payment-options">{['approved', 'declined'].map(value => <label key={value} className="payment-choice"><input type="radio" name="scenario" value={value} checked={scenario === value} onChange={() => setScenario(value)}/><span>{t(value)}</span></label>)}</div></>}</fieldset><div className="checkout-consent"><label className="checkbox-field"><input type="checkbox" name="legalConsent" required disabled={busy}/><span>{t.rich('legalConsent',{preinfo:(chunks:React.ReactNode)=><Link href={legalHref(legalPage('preinfo'),locale)} target="_blank" rel="noopener">{chunks}</Link>,sales:(chunks:React.ReactNode)=><Link href={legalHref(legalPage('sales'),locale)} target="_blank" rel="noopener">{chunks}</Link>})}</span></label><p className="field-hint">{t.rich('legalNotice',{kvkk:(chunks:React.ReactNode)=><Link href={legalHref(legalPage('kvkk'),locale)} target="_blank" rel="noopener">{chunks}</Link>})}</p></div><p className="form-error" role="alert">{error}</p><button type="submit" disabled={busy||!delivery.ready||!delivery.complete} className="button button-block checkout-submit"><Icon name="lock"/><span>{busy ? t(live?'processingLive':'processing') : t(live?'reviewLive':'review')}</span><Icon name="arrow"/></button><p className="field-hint">{t(live?'privacyLive':'privacy')} {t('testShipping')}</p></form><OrderSummary checkout/></div></>;
}
