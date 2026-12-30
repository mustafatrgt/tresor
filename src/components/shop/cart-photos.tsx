'use client';
import {useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocale} from 'next-intl';
import {useCart} from './cart-provider';
import styles from './cart-photos.module.css';

export function CartPhotos({photoKey}:{photoKey:string}){
 const {photoPreviews}=useCart();
 const photos=photoPreviews[photoKey];
 const tr=useLocale()==='tr';
 const names=tr?['Üst sol','Üst sağ','Alt sol','Alt sağ']:['Top left','Top right','Bottom left','Bottom right'];
 const [selected,setSelected]=useState<number|null>(null);
 const dialog=useRef<HTMLDialogElement>(null);
 const title=useId();
 if(!photos?.some(Boolean))return null;
 const windows=(expanded:boolean)=><span className={styles.windows}>
  {photos.map((data,i)=>data?
   <button key={i} type="button" aria-label={names[i]} aria-pressed={expanded?selected===i:undefined}
    aria-haspopup={expanded?undefined:'dialog'} onClick={()=>setSelected(i)}>
    <span className={styles.photo} style={{backgroundImage:'url(data:image/jpeg;base64,'+data+')'}}/>
   </button>:
   <span key={i} role="img" aria-label={names[i]+(tr?' boş':' empty')} className={styles.empty}>—</span>)}
 </span>;
 return <>
  {windows(false)}
  {selected!==null&&photos[selected]&&createPortal(
   <dialog className={'photo-confirm '+styles.viewer} aria-labelledby={title}
    ref={el=>{dialog.current=el;if(el&&!el.open)el.showModal()}}
    onClose={()=>setSelected(null)} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
    <div>
     <h3 id={title}>{names[selected]}</h3>
     <span className={styles.photo} role="img" aria-label={names[selected]}
      style={{backgroundImage:'url(data:image/jpeg;base64,'+photos[selected]+')'}}/>
     {windows(true)}
     <button type="button" className="text-link" onClick={()=>dialog.current?.close()}>{tr?'Kapat':'Close'}</button>
    </div>
   </dialog>,document.body)}
 </>;
}
