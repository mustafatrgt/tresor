'use client';
import {useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {useCart} from '@/components/shop/cart-provider';
import {money} from '@/lib/catalog';

export function SearchBox({onOpen}:{onOpen:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState('');
 const {catalogue}=useCart();
 const n=useTranslations('Nav'),t=useTranslations('Shop'),p=useTranslations('Products'),locale=useLocale();
 const term=query.trim().toLocaleLowerCase(locale);
 const results=term?catalogue.filter(product=>`${p.raw(`${product.id}.name`)} ${p.raw(`${product.id}.summary`)}`.toLocaleLowerCase(locale).includes(term)):[];
 function close(){dialog.current?.close();}
 return <>
  <button type="button" className="icon-button search-link" aria-label={n('search')} aria-haspopup="dialog" onClick={()=>{onOpen();dialog.current?.showModal();input.current?.focus();}}><Icon name="search"/></button>
  <dialog ref={dialog} className="header-search-dialog" aria-labelledby="header-search-title" onClose={()=>setQuery('')} onClick={event=>{
   if(event.target!==event.currentTarget) return;
   const rect=event.currentTarget.getBoundingClientRect();
   if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom) close();
  }}>
   <div className="header-search-heading"><h2 id="header-search-title">{n('search')}</h2><button type="button" className="icon-button" onClick={close} aria-label={n('close')}><Icon name="close"/></button></div>
   <form role="search" onSubmit={event=>event.preventDefault()}><label className="search-field"><Icon name="search"/><span className="sr-only">{n('search')}</span><input ref={input} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={t('search')} maxLength={120}/></label></form>
   <div role="status" className="header-search-status">{term?t('results',{count:results.length}):t('search')}</div>
   {term&&<div className="header-search-results">{results.length?results.map(product=><Link key={product.id} href={`/urun/${product.slug}`} onClick={close}><div><strong>{p.raw(`${product.id}.name`)}</strong><span>{p.raw(`${product.id}.summary`)}</span></div><span>{product.price===null?t('pricePending'):money(product.price,locale)}</span></Link>):<p>{t('empty')}</p>}</div>}
  </dialog>
 </>;
}
