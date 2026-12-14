'use client';
import {useId,useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import {FulfillmentChoice} from './fulfillment-choice';
import {useDelivery} from './delivery-provider';
import {DeliverySelector} from './delivery-selector';
export function CartDeliveryAddress(){
 const pickupText=useTranslations('Pickup'),t=useTranslations('CartAddress'),c=useTranslations('Checkout'),delivery=useDelivery(),{discount}=delivery,locale=useLocale();
 const [editing,setEditing]=useState(false),[saved,setSaved]=useState(false);const editorId=useId(),editButton=useRef<HTMLButtonElement>(null);
 const complete=delivery.complete;
 return <section className="cart-delivery-address" aria-label={t('title')}><div className="cart-address-heading"><h2>{t('title')}</h2><button ref={editButton} type="button" className="text-link" aria-expanded={editing} aria-controls={editorId} onClick={()=>{setEditing(true);setSaved(false);}}>{delivery.pickup?pickupText('change'):complete?t('edit'):t('add')}</button></div><FulfillmentChoice/>{delivery.pickup?<p className="pickup-notice">{discount?pickupText('hint',{discount:money(discount,locale)}):pickupText('hintPlain')}</p>:delivery.ready&&complete?<address><strong>{delivery.area!.neighborhood}</strong><br/>{delivery.address.street}{delivery.address.buildingNo&&<> · {c('buildingNo')}: {delivery.address.buildingNo}</>}{delivery.address.floor&&<> · {c('floor')}: {delivery.address.floor}</>}{delivery.address.apartmentNo&&<> · {c('apartmentNo')}: {delivery.address.apartmentNo}</>}<br/>{delivery.area!.district} / {delivery.area!.city}</address>:<p>{delivery.ready?t('missing'):t('loading')}</p>}<p className="cart-address-hint">{delivery.pickup?pickupText('scope'):t('scope')}</p><div id={editorId} hidden={!editing}>{editing&&<form onSubmit={event=>{event.preventDefault();if(!complete)return;setEditing(false);setSaved(true);editButton.current?.focus();}}><DeliverySelector showMethod={false}/><button type="submit" className="button" disabled={!complete}>{t('apply')}</button></form>}</div><p className="cart-address-feedback" role="status">{saved&&(delivery.pickup?pickupText('saved'):t('saved'))}</p></section>;
}
