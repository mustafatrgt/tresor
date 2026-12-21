'use client';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {productImageUrl,type Product} from '@/lib/catalog';
import {ProductVisual} from './product-visual';
const sizes='(max-width: 599px) 90vw, (max-width: 999px) 45vw, (max-width: 1099px) 30vw, 24vw';
export function ProductCardGallery({product,name}:{product:Pick<Product,'slug'|'slugEn'|'image'|'gallery'>;name:string}){
 const t=useTranslations('CardGallery'),locale=useLocale();
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))].slice(0,5);
 const [active,setActive]=useState(0),[loaded,setLoaded]=useState(false),[coverReady,setCoverReady]=useState(false);
 const buttons=useRef<(HTMLButtonElement|null)[]>([]),root=useRef<HTMLDivElement>(null);
 // A finger swiped sideways over the photo: where it started, and whether the tap that ends it should not open the product.
 const swipe=useRef<{id:number;x:number;y:number}|null>(null),swiped=useRef(false);
 // With a mouse, the other photos load once the cover is in and the card is near the screen, so the first sweep already shows them; touch screens wait for a tap.
 useEffect(()=>{
  const element=root.current;
  if(!coverReady||!element||images.length<2||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setLoaded(true);observer.disconnect();}},{rootMargin:'300px 0px'});
  observer.observe(element);return()=>observer.disconnect();
 },[coverReady,images.length]);
 const index=Math.min(active,Math.max(0,images.length-1));
 function select(next:number){setLoaded(true);setActive(next);}
 return <div ref={root} className="product-image card-gallery" data-count={images.length} onPointerEnter={()=>setLoaded(true)} onPointerDown={()=>setLoaded(true)} onPointerLeave={event=>{if(event.pointerType==='mouse')setActive(0);}}>
  <Link href={productHref(product,locale)} className="card-gallery-link" aria-label={name} onPointerDown={event=>{
   swiped.current=false;
   swipe.current=event.pointerType!=='mouse'&&images.length>1?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
  }} onPointerUp={event=>{
   const start=swipe.current;swipe.current=null;
   if(!start||start.id!==event.pointerId)return;
   const dx=event.clientX-start.x,dy=event.clientY-start.y;
   if(Math.abs(dx)<30||Math.abs(dx)<Math.abs(dy)*1.2)return;
   swiped.current=true;select((index+(dx<0?1:-1)+images.length)%images.length);
  }} onPointerCancel={()=>{swipe.current=null;}} onClick={event=>{if(swiped.current){event.preventDefault();swiped.current=false;}}} onPointerMove={event=>{
   if(event.pointerType!=='mouse'||images.length<2)return;
   const bounds=event.currentTarget.getBoundingClientRect();
   const next=Math.max(0,Math.min(images.length-1,Math.floor((event.clientX-bounds.left)/bounds.width*images.length)));
   if(next!==index)setActive(next);
  }}>
   {images.length?<>{images.map((path,i)=>i===0||loaded?<Image key={path} src={productImageUrl(path)} alt="" fill sizes={sizes} className={`card-gallery-image${i===0?' card-gallery-cover':''}`} data-active={i===index} aria-hidden="true" fetchPriority={i===0?undefined:'low'} onLoad={i===0?()=>setCoverReady(true):undefined}/>:null)}</>:<ProductVisual image={null} name={name} sizes={sizes}/>}
  </Link>
  {images.length>1&&<div className="card-gallery-dots" role="group" aria-label={t('photos',{name})}>{images.map((path,i)=><button key={path} ref={element=>{buttons.current[i]=element;}} type="button" aria-label={t('showPhoto',{number:i+1,count:images.length,name})} aria-pressed={i===index} onPointerEnter={event=>{if(event.pointerType==='mouse')select(i);}} onFocus={()=>select(i)} onClick={()=>select(i)} onKeyDown={event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?images.length-1:(i+(event.key==='ArrowRight'?1:-1)+images.length)%images.length;select(next);buttons.current[next]?.focus();
  }}><span aria-hidden="true"/></button>)}</div>}
 </div>;
}
