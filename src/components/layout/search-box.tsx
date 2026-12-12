'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {Icon} from '@/components/ui';
import {useCart} from '@/components/shop/cart-provider';
import {money} from '@/lib/catalog';

export function SearchBox({onOpen}:{onOpen:()=>void}) {
 const wrapper=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null);
 const [open,setOpen]=useState(false),[query,setQuery]=useState('');
 const {catalogue}=useCart();
 const n=useTranslations('Nav'),t=useTranslations('Shop'),p=useTranslations('Products'),locale=useLocale();
 const term=query.trim().toLocaleLowerCase(locale);
 const results=term?catalogue.filter(product=>`${p.raw(`${product.id}.name`)} ${p.raw(`${product.id}.summary`)}`.toLocaleLowerCase(locale).includes(term)):[];
 useEffect(()=>{
  if(!open) return;
  input.current?.focus();
  function dismiss(event:PointerEvent){if(!wrapper.current?.contains(event.target as Node)) setOpen(false);}
  function escape(event:KeyboardEvent){if(event.key==='Escape'){setOpen(false);trigger.current?.focus();}}
  document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',escape);
  return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',escape);};
 },[open]);
 function close(){setOpen(false);trigger.current?.focus();}
 return <div className="header-search" ref={wrapper} onBlur={event=>{
  // Safari reports null when an input blurs before a button click. Let the
  // click run; outside pointer events already handle clicks away from search.
  if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
 }}>
  <button ref={trigger} type="button" className="icon-button search-link" aria-label={n(open?'close':'search')} aria-haspopup="dialog" aria-expanded={open} aria-controls="header-search-panel" onClick={()=>{if(open) close();else {onOpen();setQuery('');setOpen(true);}}}><Icon name={open?'close':'search'}/></button>
  {open&&<div id="header-search-panel" className="header-search-panel" role="dialog" aria-label={n('search')}>
   <form role="search" className="header-search-bar" onSubmit={event=>event.preventDefault()}><label className="search-field"><span className="sr-only">{n('search')}</span><input ref={input} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={n('searchPlaceholder')} maxLength={120}/></label><button type="submit" className="icon-button" aria-label={n('search')}><Icon name="search"/></button></form>
   {term&&<><div role="status" className="header-search-status">{t('results',{count:results.length})}</div><div className="header-search-results">{results.length?results.map(product=><Link key={product.id} href={productHref(product,locale)} onClick={()=>setOpen(false)}><div><strong>{p.raw(`${product.id}.name`)}</strong><span>{p.raw(`${product.id}.summary`)}</span></div><span>{product.price===null?t('pricePending'):money(product.price,locale)}</span></Link>):<p>{t('empty')}</p>}</div></>}
  </div>}
 </div>;
}
