'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import Image from 'next/image';
import {getPalaisPrints} from '@/app/[locale]/panel/siparisler/actions';
export function PalaisPrints({id,first=1,quantity=1}:{id:string;first?:number;quantity?:number}){
 const tr=useLocale()==='tr';
 const [photos,setPhotos]=useState<(string|null)[]|null>(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(false);
 const names=tr?['Üst sol','Üst sağ','Alt sol','Alt sağ']:['Top left','Top right','Bottom left','Bottom right'];
 async function show(){
  setBusy(true);setError(false);
  try{
   if(!photos){
    const result=await getPalaisPrints(id);
    if(!result?.some(Boolean))throw Error();
    setPhotos(result);
   }else{
    const {palaisSheet}=await import('@/lib/palais-sheet');
    const pdf=await palaisSheet(photos,quantity,first);
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([new Uint8Array(pdf)],{type:'application/pdf'}));
    link.download='Votre-Palais-'+id.slice(0,8)+'.pdf';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
   }
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <section className="note-proof">
  {photos&&<>
   <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12}}>
    {photos.map((photo,i)=><figure key={i}>
     {photo?<Image unoptimized src={'data:image/jpeg;base64,'+photo} width={130} height={130} alt={names[i]} style={{maxWidth:'100%',height:'auto'}}/>:'—'}
     <figcaption>{i+1} · {names[i]}</figcaption>
    </figure>)}
   </div>
   <small>53 × 53 mm · {tr?'Gerçek boyutta (%100) yazdırın.':'Print at actual size (100%).'}</small>
  </>}
  <button type="button" className="button" disabled={busy} onClick={show}>{busy?'…':photos?(tr?'A4 PDF indir':'Download A4 PDF'):(tr?'Pencere fotoğraflarını göster':'Show window photos')}</button>
  {photos&&<button type="button" className="text-link" onClick={()=>setPhotos(null)}>{tr?'Gizle':'Hide'}</button>}
  {error&&<span role="alert">{tr?'Fotoğraflar hazırlanamadı. Tekrar deneyin.':'Could not prepare photos. Try again.'}</span>}
 </section>;
}
