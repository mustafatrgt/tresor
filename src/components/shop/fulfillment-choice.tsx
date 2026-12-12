'use client';
import {useLocale,useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import {PICKUP_DISCOUNT} from '@/lib/delivery';
import {Icon} from '@/components/ui';
import {useDelivery} from './delivery-provider';

/** Deliver or collect, as one segmented control; used on the product page, in the bag and at checkout. */
export function FulfillmentChoice(){
 const t=useTranslations('Pickup'),locale=useLocale(),{pickup,setPickup,ready}=useDelivery();
 return <div className="segmented fulfillment-choice" role="group" aria-label={t('method')}>
  <button type="button" aria-pressed={!pickup} disabled={!ready} onClick={()=>setPickup(false)}><Icon name="courier"/><span>{t('optionDelivery')}</span></button>
  <button type="button" aria-pressed={pickup} disabled={!ready} onClick={()=>setPickup(true)}><Icon name="store"/><span>{t('optionPickup')}</span><small>−{money(PICKUP_DISCOUNT,locale)}</small></button>
 </div>;
}
