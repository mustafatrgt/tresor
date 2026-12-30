'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {renderWindow,type Photos} from '@/lib/palais-photos';
import styles from './palais-photos.module.css';

export function PalaisPhotos({photos,change,busy,setBusy}:{photos:Photos;change:(next:Photos)=>void;busy:boolean;setBusy:(value:boolean)=>void}){
 const tr=useLocale()==='tr';
 const names=tr?['Üst sol','Üst sağ','Alt sol','Alt sağ']:['Top left','Top right','Bottom left','Bottom right'];
 const [selected,select]=useState(0),[error,setError]=useState(false);
 const group=useRef<HTMLDivElement>(null);
 const active=photos[selected];
 useEffect(()=>{
  group.current?.querySelectorAll('canvas').forEach((canvas,i)=>{
   const ctx=canvas.getContext('2d')!;
   ctx.clearRect(0,0,320,320);
   if(photos[i])renderWindow(ctx,photos[i],320);
  });
 },[photos]);
 function update(index:number,value:Photos[number]){
  change(photos.map((photo,i)=>i===index?value:photo));
 }
 async function read(file:File,index:number){
  setBusy(true);setError(false);
  const url=URL.createObjectURL(file);
  try{
   if(file.size>12*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
   const image=new Image();image.src=url;await image.decode();
   if(image.naturalWidth*image.naturalHeight>50000000)throw Error();
   update(index,{image,x:50,y:50,zoom:100});select(index);
  }catch{setError(true)}finally{URL.revokeObjectURL(url);setBusy(false)}
 }
 return <details className={styles.frame}>
  <summary>{tr?'Pencerelere fotoğraf ekle':'Add window photos'} · {photos.filter(Boolean).length}/4</summary>
  <p>{tr?'Bir pencere seçin. JPG, PNG veya WebP · en fazla 12 MB.':'Choose a window. JPG, PNG or WebP · up to 12 MB.'}</p>
  <div className={styles.grid} ref={group}>{names.map((name,i)=>
   <button key={name} type="button" disabled={busy} aria-pressed={selected===i} onClick={()=>select(i)}>
    <canvas width={320} height={320} aria-hidden="true"/>{name}
   </button>)}</div>
  <label className={styles.pick}>{busy?(tr?'Hazırlanıyor…':'Loading…'):names[selected]+(tr?(active?' · Değiştir':' · Fotoğraf seç'):(active?' · Replace':' · Choose photo'))}
   <input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void read(file,selected)}}/>
  </label>
  {error&&<p role="alert">{tr?'Fotoğraf açılamadı. Boyutu ve dosya türünü kontrol edin.':'Check image size and file type.'}</p>}
  {active&&<fieldset disabled={busy}>
   {(['zoom','x','y'] as const).map((key,i)=><label key={key}>{(tr?['Yakınlık','Yatay konum','Dikey konum']:['Zoom','Horizontal','Vertical'])[i]}
    <input type="range" min={i?0:100} max={i?100:300} value={active[key]} onChange={e=>update(selected,{...active,[key]:Number(e.target.value)})}/>
   </label>)}
   <button type="button" className="text-link" onClick={()=>update(selected,null)}>{tr?'Fotoğrafı kaldır':'Remove photo'}</button>
  </fieldset>}
  <p>{tr?'Seçtiğiniz kadrajlar bu tarayıcıda 7 gün saklanır. Ürünü kaldırdığınızda veya siparişi tamamladığınızda silinir.':'Cropped photos are kept in this browser for 7 days and removed when you remove the item or complete the order.'}</p>
 </details>;
}
