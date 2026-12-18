'use client';
import Image from 'next/image';
import {useEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react';
import {useTranslations} from 'next-intl';
import {productImageUrl,type Product} from '@/lib/catalog';
import {createGalleryGestures} from '@/lib/gallery-gestures';
import {ProductVisual} from './product-visual';
import {DeliveryDayBadge} from './same-day-countdown';
import styles from './product-gallery.module.css';
/** `deadline` is the same-day order cut-off ("18:00"); with it a "today / tomorrow at your door" badge sits on the photo. */
export function ProductGallery({product,deadline=null}:{product:Product;deadline?:string|null}){
 const p=useTranslations('Products'),t=useTranslations('DetailGallery'),s=useTranslations('Shop');
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))];
 const count=images.length;
 const [hovered,setHovered]=useState(false),[touchScale,setTouchScale]=useState(1),[active,setActive]=useState(0);
 const frame=useRef<HTMLDivElement>(null),lastTouch=useRef(0),gestures=useRef<ReturnType<typeof createGalleryGestures>|null>(null);
 const index=Math.min(active,Math.max(0,count-1));
 const zoomed=count>0&&(hovered||touchScale>1);
 useEffect(()=>{
  const element=frame.current;if(!element||!count)return;
  const controller=createGalleryGestures({next:()=>setActive(old=>(old+1)%count),previous:()=>setActive(old=>(old-1+count)%count),zoom:setTouchScale,origin:(x,y)=>{element.style.setProperty('--zoom-x',`${x}%`);element.style.setProperty('--zoom-y',`${y}%`);},bounds:()=>element.getBoundingClientRect()});
  gestures.current=controller;
  const points=(list:TouchList)=>Array.from(list,point=>({x:point.clientX,y:point.clientY}));
  function start(event:TouchEvent){lastTouch.current=Date.now();setHovered(false);if(controller.start(points(event.touches),event.timeStamp)&&event.cancelable)event.preventDefault();}
  function move(event:TouchEvent){lastTouch.current=Date.now();if(controller.move(points(event.touches))&&event.cancelable)event.preventDefault();}
  function end(event:TouchEvent){lastTouch.current=Date.now();controller.end(points(event.touches),event.timeStamp);}
  function cancel(){lastTouch.current=Date.now();controller.cancel();}
  element.addEventListener('touchstart',start,{passive:false});element.addEventListener('touchmove',move,{passive:false});element.addEventListener('touchend',end);element.addEventListener('touchcancel',cancel);
  return ()=>{controller.dispose();gestures.current=null;element.removeEventListener('touchstart',start);element.removeEventListener('touchmove',move);element.removeEventListener('touchend',end);element.removeEventListener('touchcancel',cancel);};
 },[count]);
 function pointAt(element:HTMLDivElement,x:number,y:number){const box=element.getBoundingClientRect();element.style.setProperty('--zoom-x',`${Math.max(0,Math.min(100,(x-box.left)/box.width*100))}%`);element.style.setProperty('--zoom-y',`${Math.max(0,Math.min(100,(y-box.top)/box.height*100))}%`);}
 function follow(event:PointerEvent<HTMLDivElement>){if(event.pointerType!=='mouse'||!count||Date.now()-lastTouch.current<800)return;setHovered(true);pointAt(event.currentTarget,event.clientX,event.clientY);}
 function select(next:number){gestures.current?.reset();setActive(next);}
 function move(delta:number){if(count>1){gestures.current?.reset();setActive(old=>(old+delta+count)%count);}}
 return <section className={styles.gallery} aria-label={t('title')}>
  <div ref={frame} className={styles.frame} data-zoomed={zoomed} data-touch-zoomed={touchScale>1} style={{aspectRatio:product.galleryAspectRatio??'3 / 4',touchAction:touchScale>1?'none':'pan-y','--zoom-scale':touchScale>1?touchScale:hovered?2.2:1} as CSSProperties} onPointerMove={follow} onPointerLeave={()=>setHovered(false)} onDragStart={event=>event.preventDefault()} role={count>1?'button':undefined} aria-label={count>1?t('next'):undefined} tabIndex={count?0:undefined} onClick={()=>{if(Date.now()-lastTouch.current>=800)move(1);}} onKeyDown={event=>{
   if(['Escape','0'].includes(event.key)){gestures.current?.reset();setHovered(false);return;}
   if(['+','='].includes(event.key)){event.preventDefault();setHovered(false);gestures.current?.zoomTo(Math.min(4,touchScale+1));return;}
   if(event.key==='-'){event.preventDefault();setHovered(false);gestures.current?.zoomTo(Math.max(1,touchScale-1));return;}
   if(['ArrowLeft','ArrowRight','Enter',' '].includes(event.key)){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}
  }}>
   <ProductVisual image={images[index]??null} name={p.raw(`${product.id}.name`)} sizes={zoomed?'(max-width: 599px) 180vw, 1360px':'(max-width: 599px) 95vw, 680px'} preload/>
   {deadline&&<DeliveryDayBadge deadline={deadline}/>}
  </div>
  {count>0&&<p className={styles.touchHint}>{t(count>1?'touchHint':'touchZoomHint')}</p>}
  {count>1&&<span className="sr-only" aria-live="polite" aria-atomic="true">{index+1} / {count}</span>}
  {count>1&&<div className={styles.thumbnails}>{images.map((image,i)=><button key={image} type="button" aria-label={s('gallery',{number:i+1})} aria-pressed={i===index} onClick={()=>select(i)}><Image src={productImageUrl(image)} alt="" width={176} height={176} sizes="88px"/></button>)}</div>}
 </section>;
}
