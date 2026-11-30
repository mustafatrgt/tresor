'use client';
import Image from 'next/image';
import {useRef,useState} from 'react';
import {useTranslations} from 'next-intl';
import {productImageUrl,type Product} from '@/lib/catalog';
import {ProductVisual} from './product-visual';
import {Icon} from '@/components/ui';
import styles from './product-gallery.module.css';
export function ProductGallery({product}:{product:Product}){
 const p=useTranslations('Products'),t=useTranslations('DetailGallery'),s=useTranslations('Shop');
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))];
 const [active,setActive]=useState(0),touch=useRef<{x:number;y:number}|null>(null);
 const index=Math.min(active,Math.max(0,images.length-1));
 function move(delta:number){if(images.length>1)setActive((index+delta+images.length)%images.length);}
 return <section className={styles.gallery} aria-label={t('title')}>
  <div className={styles.frame} tabIndex={images.length>1?0:undefined} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}}} onTouchStart={event=>{const point=event.touches[0];touch.current={x:point.clientX,y:point.clientY};}} onTouchEnd={event=>{const start=touch.current;touch.current=null;if(!start)return;const point=event.changedTouches[0],dx=point.clientX-start.x,dy=point.clientY-start.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)move(dx<0?1:-1);}}>
   <ProductVisual image={images[index]??null} name={p.raw(`${product.id}.name`)} sizes="(max-width: 599px) 90vw, 480px" preload/>
   {images.length>1&&<div className={styles.controls}><button type="button" aria-label={t('previous')} onClick={()=>move(-1)}><Icon name="arrow"/></button><span className={styles.counter} aria-live="polite" aria-atomic="true">{index+1} / {images.length}</span><button type="button" aria-label={t('next')} onClick={()=>move(1)}><Icon name="arrow"/></button></div>}
  </div>
  {images.length>1&&<div className={styles.thumbnails}>{images.map((image,i)=><button key={image} type="button" aria-label={s('gallery',{number:i+1})} aria-pressed={i===index} onClick={()=>setActive(i)}><Image src={productImageUrl(image)} alt="" width={80} height={80}/></button>)}</div>}
 </section>;
}
