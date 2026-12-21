'use client';
import Image from 'next/image';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {productImageUrl,type Product} from '@/lib/catalog';
import {ProductVisual} from './product-visual';
const sizes='(max-width: 599px) 90vw, (max-width: 999px) 45vw, (max-width: 1099px) 30vw, 24vw';
export function ProductCardGallery({product,name}:{product:Pick<Product,'slug'|'slugEn'|'image'|'gallery'>;name:string}){
 const t=useTranslations('CardGallery'),locale=useLocale();
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))].slice(0,5);
 const [active,setActive]=useState(0),[loaded,setLoaded]=useState(1),[coverReady,setCoverReady]=useState(false),[dragging,setDragging]=useState(false);
 const buttons=useRef<(HTMLButtonElement|null)[]>([]),root=useRef<HTMLDivElement>(null);
 // A finger on the photo: where it went down, whether it is turning the photos sideways, and whether the tap that ends it should not open the product.
 const swipe=useRef<{id:number;x:number;y:number;width:number;sideways:boolean|null}|null>(null),swiped=useRef(false);
 // Photos past the cover load only when needed: with a mouse, all of them once the cover is in and the card is near the screen, so the first sweep
 // already shows them; on touch screens just the second one, so a first swipe has a photo to slide in, and the rest at the first touch.
 useEffect(()=>{
  const element=root.current;
  if(!coverReady||!element||images.length<2)return;
  const mouse=matchMedia('(hover: hover) and (pointer: fine)').matches;
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setLoaded(old=>Math.max(old,mouse?images.length:2));observer.disconnect();}},{rootMargin:'300px 0px'});
  observer.observe(element);return()=>observer.disconnect();
 },[coverReady,images.length]);
 const index=Math.min(active,Math.max(0,images.length-1));
 function loadAll(){setLoaded(images.length);}
 function select(next:number){loadAll();setActive(next);}
 function drag(px:number){root.current?.style.setProperty('--card-drag',`${px}px`);}
 return <div ref={root} className="product-image card-gallery" data-count={images.length} data-dragging={dragging} onPointerEnter={loadAll} onPointerDown={loadAll} onPointerLeave={event=>{if(event.pointerType==='mouse')setActive(0);}}>
  <Link href={productHref(product,locale)} className="card-gallery-link" aria-label={name} onPointerDown={event=>{
   swiped.current=false;
   swipe.current=event.pointerType!=='mouse'&&images.length>1?{id:event.pointerId,x:event.clientX,y:event.clientY,width:event.currentTarget.getBoundingClientRect().width,sideways:null}:null;
  }} onPointerUp={event=>{
   const start=swipe.current;swipe.current=null;
   if(!start?.sideways||start.id!==event.pointerId)return;
   swiped.current=true;setDragging(false);drag(0);
   const dx=event.clientX-start.x,next=index+(dx<0?1:-1);
   if(Math.abs(dx)>Math.min(60,start.width*.2)&&next>=0&&next<images.length)setActive(next);
  }} onPointerCancel={()=>{swipe.current=null;setDragging(false);drag(0);}} onClick={event=>{if(swiped.current){event.preventDefault();swiped.current=false;}}} onPointerMove={event=>{
   const start=swipe.current;
   if(start&&start.id===event.pointerId){
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if(start.sideways===null&&Math.hypot(dx,dy)>8){start.sideways=Math.abs(dx)>Math.abs(dy);if(start.sideways)setDragging(true);}
    // The photo follows the finger; past the first or last one it gives only a little, like a page that will not turn.
    if(start.sideways)drag((dx>0&&index===0)||(dx<0&&index===images.length-1)?dx/3:dx);
    return;
   }
   if(event.pointerType!=='mouse'||images.length<2)return;
   const bounds=event.currentTarget.getBoundingClientRect();
   const next=Math.max(0,Math.min(images.length-1,Math.floor((event.clientX-bounds.left)/bounds.width*images.length)));
   if(next!==index)setActive(next);
  }}>
   {images.length?<>{images.map((path,i)=><span key={path} className="card-gallery-slide" data-active={i===index} style={{'--card-offset':i-index} as CSSProperties}>{i<loaded?<Image src={productImageUrl(path)} alt="" fill sizes={sizes} className={`card-gallery-image${i===0?' card-gallery-cover':''}`} aria-hidden="true" fetchPriority={i===0?undefined:'low'} onLoad={i===0?()=>setCoverReady(true):undefined}/>:null}</span>)}</>:<ProductVisual image={null} name={name} sizes={sizes}/>}
  </Link>
  {images.length>1&&<div className="card-gallery-dots" role="group" aria-label={t('photos',{name})}>{images.map((path,i)=><button key={path} ref={element=>{buttons.current[i]=element;}} type="button" aria-label={t('showPhoto',{number:i+1,count:images.length,name})} aria-pressed={i===index} onPointerEnter={event=>{if(event.pointerType==='mouse')select(i);}} onFocus={()=>select(i)} onClick={()=>select(i)} onKeyDown={event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?images.length-1:(i+(event.key==='ArrowRight'?1:-1)+images.length)%images.length;select(next);buttons.current[next]?.focus();
  }}><span aria-hidden="true"/></button>)}</div>}
 </div>;
}
