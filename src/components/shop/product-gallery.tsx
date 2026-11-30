'use client';
import Image from 'next/image';
import {useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {useTranslations} from 'next-intl';
import {productImageUrl,type Product} from '@/lib/catalog';
import {ProductVisual} from './product-visual';
import {Icon} from '@/components/ui';
import styles from './product-gallery.module.css';
export function ProductGallery({product}:{product:Product}){
 const p=useTranslations('Products'),t=useTranslations('DetailGallery'),s=useTranslations('Shop');
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))];
 const [hovered,setHovered]=useState(false),[pinned,setPinned]=useState(false);
 const [active,setActive]=useState(0),touch=useRef<{x:number;y:number}|null>(null);
 const index=Math.min(active,Math.max(0,images.length-1));
 const zoomed=images.length>0&&(hovered||pinned);
 function pointAt(element:HTMLDivElement,x:number,y:number){const rect=element.getBoundingClientRect();element.style.setProperty('--zoom-x',`${Math.max(0,Math.min(100,(x-rect.left)/rect.width*100))}%`);element.style.setProperty('--zoom-y',`${Math.max(0,Math.min(100,(y-rect.top)/rect.height*100))}%`);}
 function follow(event:PointerEvent<HTMLDivElement>){if(event.pointerType!=='mouse'||!images.length)return;if((event.target as Element).closest('button')){setHovered(false);return;}setHovered(true);pointAt(event.currentTarget,event.clientX,event.clientY);}
 function move(delta:number){if(images.length>1)setActive((index+delta+images.length)%images.length);}
 return <section className={styles.gallery} aria-label={t('title')}>
  <div className={styles.frame} data-zoomed={zoomed} style={{aspectRatio:product.galleryAspectRatio??'3 / 4',touchAction:pinned?'none':'pan-y pinch-zoom'} as CSSProperties} onPointerMove={follow} onPointerLeave={()=>setHovered(false)} onDragStart={event=>event.preventDefault()} tabIndex={images.length>1?0:undefined} onKeyDown={event=>{if(event.key==='Escape'){setPinned(false);setHovered(false);return;}if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}}} onTouchStart={event=>{const point=event.touches[0];touch.current={x:point.clientX,y:point.clientY};}} onTouchMove={event=>{if(pinned){const point=event.touches[0];pointAt(event.currentTarget,point.clientX,point.clientY);}}} onTouchEnd={event=>{if(pinned)return;const start=touch.current;touch.current=null;if(!start)return;const point=event.changedTouches[0],dx=point.clientX-start.x,dy=point.clientY-start.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)move(dx<0?1:-1);}}>
   <ProductVisual image={images[index]??null} name={p.raw(`${product.id}.name`)} sizes={zoomed?'(max-width: 599px) 180vw, 1360px':'(max-width: 599px) 95vw, 680px'} preload/>
   {images.length>0&&<button type="button" className={styles.zoomButton} aria-label={t(pinned?'zoomOut':'zoomIn')} aria-pressed={pinned} onClick={()=>{setPinned(old=>!old);setHovered(false);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5M7.5 10.5h6"/>{!pinned&&<path d="M10.5 7.5v6"/>}</svg></button>}
   {images.length>1&&<div className={styles.controls}><button type="button" aria-label={t('previous')} onClick={()=>move(-1)}><Icon name="arrow"/></button><span className={styles.counter} aria-live="polite" aria-atomic="true">{index+1} / {images.length}</span><button type="button" aria-label={t('next')} onClick={()=>move(1)}><Icon name="arrow"/></button></div>}
  </div>
  {images.length>1&&<div className={styles.thumbnails}>{images.map((image,i)=><button key={image} type="button" aria-label={s('gallery',{number:i+1})} aria-pressed={i===index} onClick={()=>setActive(i)}><Image src={productImageUrl(image)} alt="" width={80} height={80}/></button>)}</div>}
 </section>;
}
