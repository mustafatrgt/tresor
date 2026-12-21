'use client';
import {useLocale,useTranslations} from 'next-intl';
import {money} from '@/lib/catalog';
import {useDelivery} from './delivery-provider';

/** The delivery line of a bag summary: free, the distance fee, or what is still needed to work it out. */
export function ShippingAmount({pickupLabel}:{pickupLabel:string}){
 const t=useTranslations('Cart'),locale=useLocale(),{pickup,quote}=useDelivery();
 if(pickup)return <>{pickupLabel}</>;
 if(quote.status==='ok')return <>{quote.fee>0?money(quote.fee,locale):t('shippingFree')}</>;
 if(quote.status==='tooFar')return <>{t('shippingTooFar')}</>;
 return <>{quote.status==='missing'?t('shippingLocation'):t('shippingPending')}</>;
}
