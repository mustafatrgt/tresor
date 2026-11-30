'use client';
import Image from 'next/image';
import {useRef,useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {productImageUrl,type Product} from '@/lib/catalog';
import {ProductVisual} from './product-visual';
const sizes='(max-width: 599px) 90vw, (max-width: 999px) 45vw, (max-width: 1099px) 30vw, 24vw';
export function ProductCardGallery({product,name}:{product:Pick<Product,'slug'|'image'|'gallery'>;name:string}){
 const t=useTranslations('CardGallery');
 const images=[...new Set([product.image,...product.gallery].filter((path):path is string=>Boolean(path)))].slice(0,5);
 const [active,setActive]=useState(0),[interacting,setInteracting]=useState(false);
 const buttons=useRef<(HTMLButtonElement|null)[]>([]);
 const index=Math.min(active,Math.max(0,images.length-1));
 function select(next:number){setInteracting(true);setActive(next);}
 return <div className="product-image card-gallery" onPointerLeave={event=>{if(event.pointerType==='mouse')setActive(0);}}>
  <Link href={`/urun/${product.slug}`} className="card-gallery-link" aria-label={name} onPointerMove={event=>{
   if(event.pointerType!=='mouse'||images.length<2)return;
   const bounds=event.currentTarget.getBoundingClientRect();
   const next=Math.max(0,Math.min(images.length-1,Math.floor((event.clientX-bounds.left)/bounds.width*images.length)));
   if(!interacting)setInteracting(true);if(next!==index)setActive(next);
  }}>
   {images.length?<>{images.map((path,i)=>i===0||interacting?<Image key={path} src={productImageUrl(path)} alt="" fill sizes={sizes} className={`card-gallery-image${i===0?' card-gallery-cover':''}`} data-active={i===index} aria-hidden="true"/>:null)}</>:<ProductVisual image={null} name={name} sizes={sizes}/>}
  </Link>
  {images.length>1&&<div className="card-gallery-dots" role="group" aria-label={t('photos',{name})}>{images.map((path,i)=><button key={path} ref={element=>{buttons.current[i]=element;}} type="button" aria-label={t('showPhoto',{number:i+1,count:images.length,name})} aria-pressed={i===index} onPointerEnter={event=>{if(event.pointerType==='mouse')select(i);}} onFocus={()=>select(i)} onClick={()=>select(i)} onKeyDown={event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?images.length-1:(i+(event.key==='ArrowRight'?1:-1)+images.length)%images.length;select(next);buttons.current[next]?.focus();
  }}><span aria-hidden="true"/></button>)}</div>}
 </div>;
}
