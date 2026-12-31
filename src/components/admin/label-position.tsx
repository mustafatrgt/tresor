'use client';
import {useLocale} from 'next-intl';
import {useState} from 'react';
import styles from './label-position.module.css';

type Props={palais:boolean;quantity:number;slot:number;onSelect:(slot:number)=>void;busy:boolean};
export function LabelPosition({palais,quantity,slot,onSelect,busy}:Props){
 const tr=useLocale()==='tr';
 const [feed,setFeed]=useState(false);
 const count=palais?6:8;
 const pages=Math.ceil((slot-1+quantity)/count);
 const strip=<div className={styles.strip}>{tr?'Renkli şerit':'Colour strip'}</div>;
 return <fieldset className={styles.selector} disabled={busy}>
  <legend>{tr?'İlk etiket konumu':'Starting label'}</legend>
  <div className={styles.tabs}>
   <button type="button" aria-pressed={!feed} onClick={()=>setFeed(false)}>{tr?'Çıktı':'Printed sheet'}</button>
   <button type="button" aria-pressed={feed} onClick={()=>setFeed(true)}>{tr?'Yazıcıya yerleştirirken':'Loading the printer'}</button>
  </div>
  <div className={styles.sheet}>
   {!feed&&strip}
   <div className={styles.grid} data-palais={palais}>
    {Array.from({length:count},(_,i)=>{
     const n=feed?count-i:i+1;
     return <button key={n} type="button" aria-pressed={slot===n} data-used={n>=slot&&n<slot+quantity} onClick={()=>onSelect(n)}>{n}</button>
    })}
   </div>
   {feed&&strip}
  </div>
  <small>{feed?(tr?'Şerit alttayken kâğıttaki konuma dokunun.':'With the strip at the bottom, select a position.'):(tr?'Şerit üstteyken ilk boş etiketi seçin.':'With the strip at the top, select the first free label.')}</small>
  <strong aria-live="polite">{tr?'Başlangıç':'Start'} {slot} · {quantity} {tr?'etiket':'label(s)'} · {pages} {tr?'sayfa':'page(s)'}</strong>
  {pages>1&&<small>{tr?'Sonraki sayfa 1. etiketten başlar.':'The next sheet starts at label 1.'}</small>}
 </fieldset>;
}
