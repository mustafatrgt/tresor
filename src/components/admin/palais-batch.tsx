'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {getPalaisPrints} from '@/app/[locale]/panel/siparisler/actions';
import {drawNote,layoutNote,loadNoteFont,savedNote,templates} from '@/lib/note-layout';

type Line={id:string;quantity:number;message:string;snapshot:unknown;photos:boolean};

async function noteImage(item:Line){
 await loadNoteFont(item.message);
 const canvas=document.createElement('canvas');
 const {width,height}=templates.palais;
 canvas.width=Math.round(width*6);
 canvas.height=height*6;
 const ctx=canvas.getContext('2d')!;
 const saved=savedNote(item.snapshot,item.message);
 const layout=saved?.kind==='palais'?saved:layoutNote(ctx,'palais',item.message);
 ctx.setTransform(canvas.width/width,0,0,6,0,0);
 drawNote(ctx,layout,width/2,height/2);
 return canvas.toDataURL();
}

export function PalaisBatch({items}:{items:Line[]}){
 const tr=useLocale()==='tr';
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const count=items.reduce((sum,item)=>sum+item.quantity,0);
 if(count<2||!items.some(item=>item.photos||item.message.trim()))return null;
 async function download(photos:boolean){
  setBusy(true);setError(false);
  try{
   const rows=[],labels=[];
   let first=1;
   for(const item of items){
    if(photos&&item.photos){
     const images=await getPalaisPrints(item.id);
     if(!images?.some(Boolean))throw Error();
     for(let n=0;n<item.quantity;n++)rows.push({images,box:first+n});
    }
    if(!photos&&item.message.trim()){
     const png=await noteImage(item);
     for(let n=0;n<item.quantity;n++)labels.push({png,box:first+n});
    }
    first+=item.quantity;
   }
   const bytes=photos?await (await import('@/lib/palais-sheet')).photoRows(rows)
     :await (await import('@/lib/note-sheet')).noteRows(true,1,labels);
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
   link.download='Palais-'+items[0].id.slice(0,8)+(photos?'-photos':'-notes')+'.pdf';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <section className="note-proof">
  <strong>Votre Palais · {count} {tr?'kutu':'boxes'}</strong>
  <small>{tr?'Fotoğraflarda ilk sayı kutuyu, ikinci sayı pencereyi gösterir. Notları aynı kutu numarasıyla eşleştirin. %100 ölçekte yazdırın.':'Match box / window numbers to the box number below each note. Print at 100%.'}</small>
  {items.some(i=>i.photos)&&<button type="button" className="button" disabled={busy} onClick={()=>download(true)}>{tr?'Tüm fotoğraflar · A4 PDF':'All photos · A4 PDF'}</button>}
  {items.some(i=>i.message.trim())&&<button type="button" className="button" disabled={busy} onClick={()=>download(false)}>{tr?'Tüm notlar · A4 PDF':'All notes · A4 PDF'}</button>}
  {error&&<p role="alert">{tr?'PDF hazırlanamadı. Tekrar deneyin.':'Could not generate PDF. Try again.'}</p>}
 </section>;
}
