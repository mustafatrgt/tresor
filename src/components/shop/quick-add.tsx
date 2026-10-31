'use client';
import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {validStreet} from '@/lib/delivery';
import type {Product} from '@/lib/catalog';
import {Link} from '@/i18n/navigation';
import {useCart} from './cart-provider';
import {useDelivery} from './delivery-provider';
import {DeliverySelector} from './delivery-selector';
import {Icon} from '@/components/ui';
export function QuickAdd({product}:{product:Product}) {
 const t=useTranslations('Shop'),p=useTranslations('Products'),d=useTranslations('Delivery'),addressText=useTranslations('Checkout');
 const {add,ready}=useCart(),delivery=useDelivery();const [choose,setChoose]=useState(false),[added,setAdded]=useState(false);
 return <div className="quick-add">{choose&&<DeliverySelector/>}<button type="button" className="button button-outline" disabled={!ready||!delivery.ready||product.price===null} aria-label={t('addNamed',{name:p.raw(`${product.id}.name`)})} onClick={()=>{if(!delivery.area||!validStreet(delivery.address.street)){setChoose(true);return;}add({productId:product.id,quantity:1,message:''});setAdded(true);setChoose(false);}}>{t('add')}<Icon name="bag"/></button><div className="quick-add-feedback" role="status">{added?<><span>{t('added')}</span> <Link href="/sepet" className="text-link">{t('goCart')} →</Link></>:choose&&(!delivery.area||!validStreet(delivery.address.street))?(delivery.area?addressText('streetRequired'):d('required')):null}</div></div>;
}
