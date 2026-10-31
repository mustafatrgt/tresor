'use client';
import {useTranslations} from 'next-intl';
import {useDelivery} from './delivery-provider';
export function FulfillmentChoice(){
 const t=useTranslations('Pickup'),{pickup,setPickup,ready}=useDelivery();
 return <div className="fulfillment-choice" role="group" aria-label={t('method')}><button type="button" aria-pressed={!pickup} disabled={!ready} onClick={()=>setPickup(false)}>{t('delivery')}</button><button type="button" aria-pressed={pickup} disabled={!ready} onClick={()=>setPickup(true)}><span>{t('pickup')}</span><strong>{t('benefit')}</strong></button></div>;
}
