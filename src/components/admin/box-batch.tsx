'use client';
import {useState} from 'react';
import {useLocale} from 'next-intl';
import {getPalaisPrints} from '@/app/[locale]/panel/siparisler/actions';
import {drawNote,layoutNote,loadNoteFont,savedNote,templates} from '@/lib/note-layout';

import type {boxKind} from '@/components/shop/box-kind';

type Line={kind:NonNullable<ReturnType<typeof boxKind>>;first:number;id:string;quantity:number;message:string;snapshot:unknown;photos:boolean};

async function noteImage(item:Line){
 await loadNoteFont(item.message);
 const canvas=document.createElement('canvas');
 const {width,height}=templates[item.kind];
 canvas.width=Math.round(width*6);
 canvas.height=height*6;
 const ctx=canvas.getContext('2d')!;
 const saved=savedNote(item.snapshot,item.message);
 const layout=saved?.kind===item.kind?saved:layoutNote(ctx,item.kind,item.message);
 ctx.setTransform(canvas.width/width,0,0,6,0,0);
 drawNote(ctx,layout,width/2,height/2);
 return canvas.toDataURL();
}

export function BoxBatch({items,palais}:{items:Line[];palais:boolean}){
 const tr=useLocale()==='tr';
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const count=items.reduce((sum,item)=>sum+item.quantity,0);
 if(count<2||!items.some(item=>item.photos||item.message.trim()))return null;
 async function download(photos:boolean){
  setBusy(true);setError(false);
  try{
   const rows=[],labels=[];

   for(const item of items){
    const first=item.first;
    if(photos&&item.photos){
     const images=await getPalaisPrints(item.id);
     if(!images?.some(Boolean))throw Error();
     for(let n=0;n<item.quantity;n++)rows.push({images,box:first+n});
    }
    if(!photos&&item.message.trim()){
     const png=await noteImage(item);
     for(let n=0;n<item.quantity;n++)labels.push({png,box:first+n});
    }

   }
   const bytes=photos?await (await import('@/lib/palais-sheet')).photoRows(rows)
     :await (await import('@/lib/note-sheet')).noteRows(palais,1,labels);
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
   link.download=(palais?'Palais-':'Tresor-')+items[0].id.slice(0,8)+(photos?'-photos':'-notes-210x332')+'.pdf';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <section className="note-proof">
  <strong>{palais?'Votre Palais':Array.from(new Set(items.map(i=>i.kind[0].toUpperCase()+i.kind.slice(1)))).join(' · ')} · {count} {tr?'kutu':'boxes'}</strong>
  <small>210 × 332 mm · {palais?6:8} {tr?'etiket':'labels'} · {!palais?(tr?'Notların yanındaki kutu numaralarını siparişle eşleştirin. %100 ölçekte yazdırın.':'Match label numbers to the order. Print at 100%.'):tr?'Fotoğraflarda ilk sayı kutuyu, ikinci sayı pencereyi gösterir. Notları aynı kutu numarasıyla eşleştirin. %100 ölçekte yazdırın.':'Match box / window numbers to the box number below each note. Print at 100%.'}</small>
  {palais&&<small>{tr?'Etiket baskısında 29 mm boşluk olan kenar sayfanın üstüdür.':'For labels, the edge with a 29 mm margin is the top.'}</small>}
  {items.some(i=>i.photos)&&<button type="button" className="button" disabled={busy} onClick={()=>download(true)}>{tr?'Tüm fotoğraflar · A4 PDF':'All photos · A4 PDF'}</button>}
  {items.some(i=>i.message.trim())&&<button type="button" className="button" disabled={busy} onClick={()=>download(false)}>{tr?'Tüm notlar · 210 × 332 mm PDF':'All notes · 210 × 332 mm PDF'}</button>}
  {error&&<p role="alert">{tr?'PDF hazırlanamadı. Tekrar deneyin.':'Could not generate PDF. Try again.'}</p>}
 </section>;
}
