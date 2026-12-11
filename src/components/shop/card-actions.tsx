'use client';
import {useEffect,useState} from 'react';
import {useTranslations} from 'next-intl';
import type {Product} from '@/lib/catalog';
import {PriceTag} from './merch';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useDelivery} from './delivery-provider';
import {useQuickView} from './quick-view';

/** Price and the add button at the foot of a product card. */
export function CardActions({product,name}:{product:Pick<Product,'id'|'price'|'compareAtPrice'>;name:string}){
 const {add,ready}=useCart(),delivery=useDelivery(),openQuickView=useQuickView();
 const t=useTranslations('Shop'),q=useTranslations('QuickView');
 const [justAdded,setJustAdded]=useState(false);
 useEffect(()=>{if(!justAdded)return;const timer=window.setTimeout(()=>setJustAdded(false),1600);return()=>window.clearTimeout(timer);},[justAdded]);
 if(product.price===null)return <div className="card-actions"><PriceTag product={product} className="card-price"/></div>;
 return <div className="card-actions">
  <PriceTag product={product} className="card-price"/>
  <button type="button" className="bag-button card-add" data-added={justAdded} disabled={!ready||!delivery.ready} aria-label={t('addNamed',{name})} onClick={()=>{
   // Without a delivery area the quick view asks for it first, instead of squeezing a form into the card.
   if(!delivery.complete){openQuickView(product.id);return;}
   add({productId:product.id,quantity:1,message:''});setJustAdded(true);
  }}><Icon name={justAdded?'check':'bag'}/><span className="card-add-label">{justAdded?q('added'):t('add')}</span></button>
 </div>;
}

export function QuickViewButton({productId,name}:{productId:string;name:string}){
 const openQuickView=useQuickView(),t=useTranslations('QuickView');
 return <button type="button" className="card-icon-button quick-view-button" aria-label={t('open',{name})} aria-haspopup="dialog" onClick={()=>openQuickView(productId)}><Icon name="eye"/></button>;
}
