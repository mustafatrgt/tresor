'use client';
import {useEffect,useState} from 'react';
import {useTranslations} from 'next-intl';
import type {Product} from '@/lib/catalog';
import {PriceTag} from './merch';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useQuickView} from './quick-view';

/** Price and the add button at the foot of a product card. */
export function CardActions({product,name}:{product:Pick<Product,'id'|'price'|'compareAtPrice'>;name:string}){
 const {add,ready}=useCart();
 const t=useTranslations('Shop'),q=useTranslations('QuickView');
 const [justAdded,setJustAdded]=useState(false);
 useEffect(()=>{if(!justAdded)return;const timer=window.setTimeout(()=>setJustAdded(false),1600);return()=>window.clearTimeout(timer);},[justAdded]);
 if(product.price===null)return <div className="card-actions"><PriceTag product={product} className="card-price"/></div>;
 return <div className="card-actions">
  <PriceTag product={product} className="card-price"/>
  <button type="button" className="bag-button card-add" data-added={justAdded} disabled={!ready} aria-label={t('addNamed',{name})} onClick={()=>{
   add({productId:product.id,quantity:1,message:''});setJustAdded(true);
  }}><Icon name={justAdded?'check':'bag'}/><span className="card-add-label">{justAdded?q('added'):t('add')}</span></button>
 </div>;
}

export function QuickViewButton({productId,name}:{productId:string;name:string}){
 const openQuickView=useQuickView(),t=useTranslations('QuickView');
 return <button type="button" className="card-icon-button quick-view-button" aria-label={t('open',{name})} aria-haspopup="dialog" onClick={()=>openQuickView(productId)}><Icon name="eye"/></button>;
}

/**
 * The invitation at the foot of a card: every product can carry a personal message, and buyers should learn
 * that before they add it. Opens the quick view with the message field ready.
 */
export function MessageInvite({productId,name}:{productId:string;name:string}){
 const openQuickView=useQuickView(),t=useTranslations('Shop');
 return <button type="button" className="card-message" aria-label={t('messageInviteNamed',{name})} aria-haspopup="dialog" onClick={()=>openQuickView(productId,{note:true})}><Icon name="pen"/><span>{t('messageInvite')}</span></button>;
}
