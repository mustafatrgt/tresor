'use client';
import {NoteProof} from '@/components/shop/note-proof';
import {LabelPosition} from './label-position';
import styles from './label-position.module.css';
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

export function BoxBatch({items,palais,sample=false}:{items:Line[];palais:boolean;sample?:boolean}){
 const tr=useLocale()==='tr';
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState(false);
 const [slot,setSlot]=useState(1);
 const count=items.reduce((sum,item)=>sum+item.quantity,0);
 if((count<2&&!sample)||!items.some(item=>item.photos||item.message.trim()))return null;
 async function download(photos:boolean){
  setBusy(true);setError(false);
  try{
   const rows=[],labels=[];
   const photoCache=new Map<string,(string|null)[]>();

   for(const item of items){
    const first=item.first;
    if(photos&&item.photos){
     const images=photoCache.get(item.id)??await getPalaisPrints(item.id);
     if(!images?.some(Boolean))throw Error();
     photoCache.set(item.id,images);
     for(let n=0;n<item.quantity;n++)rows.push({images,box:first+n});
    }
    if(!photos&&item.message.trim()){
     const png=await noteImage(item);
     for(let n=0;n<item.quantity;n++)labels.push({png,box:first+n});
    }

   }
   const bytes=photos?await (await import('@/lib/palais-sheet')).photoRows(rows)
     :await (await import('@/lib/note-sheet')).noteRows(palais,slot,labels);
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
   link.download=(palais?'Palais-':'Tresor-')+items[0].id.slice(0,8)+(photos?'-photos':'-notes-210x332-'+slot)+'.pdf';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <section className="note-proof">
  <strong>{palais?'Votre Palais':sample?'Fiesta · Dolce · Kaleido':Array.from(new Set(items.map(i=>i.kind[0].toUpperCase()+i.kind.slice(1)))).join(' · ')} · {count} {tr?'kutu':'boxes'}</strong>
  {items.some(i=>i.message.trim())&&<>
   <small>210 × 332 mm · {palais?6:8} {tr?'etiket · %100 ölçekte yazdırın. Sayfaya sığdırmayı kapatın.':'labels · Print at 100% with fit to page off.'}</small>
   <LabelPosition palais={palais} quantity={items.reduce((total,item)=>total+(item.message.trim()?item.quantity:0),0)} slot={slot} onSelect={setSlot} busy={busy}/>
   {palais&&<small>{tr?'Çıktıda renkli şerit üstte kalmalı. Yukarıdan aşağıya kutu sırası':'Colour strip at the top. Box order from top to bottom'} · {items.filter(i=>i.message.trim()).flatMap(i=>Array.from({length:i.quantity},(_,n)=>i.first+n)).join(' → ')}</small>}
  </>}
  {items.some(i=>i.photos)&&<button type="button" className="button" disabled={busy} onClick={()=>download(true)}>{tr?'Tüm fotoğraflar · A4 PDF':'All photos · A4 PDF'}</button>}
  {items.some(i=>i.message.trim())&&<button type="button" className="button" disabled={busy} onClick={()=>download(false)}>{busy?(tr?'Hazırlanıyor…':'Preparing…'):sample?(tr?'Örnek PDF indir':'Download sample PDF'):tr?'Tüm notlar · 210 × 332 mm PDF':'All notes · 210 × 332 mm PDF'}</button>}
  {error&&<p role="alert">{tr?'PDF hazırlanamadı. Tekrar deneyin.':'Could not generate PDF. Try again.'}</p>}
 </section>;
}

export function LabelSamples(){
 const tr=useLocale()==='tr';
 const [palais,setPalais]=useState(false);
 const [full,setFull]=useState(false);
 const [active,setActive]=useState(0);
 const [messages,setMessages]=useState(['İyi ki varsın, Ece!','Mutlu yıllar, Deniz!','Canım annem, her şey için teşekkürler.','Nice güzel yıllara!','Seni çok seviyorum.','Yeni işinde başarılar!','Geçmiş olsun, Ada.','Birlikte nice yıllara!']);
 const kinds=['fiesta','dolce','kaleido'] as const;
 const items:Line[]=messages.slice(0,full?(palais?6:8):1).map((message,i)=>({
  message:message.trim(),first:i+1,id:'demo-'+i,kind:palais?'palais':kinds[i%3],quantity:1,snapshot:null,photos:false
 }));
 const index=active<items.length?active:0;
 const missing=items.findIndex(item=>!item.message);
 return <details className={styles.sample} id="etiket-deneme">
  <summary>{tr?'Etiket baskı denemesi':'Test label printing'}</summary>
  <div className={styles.tabs}>
   <button type="button" aria-pressed={!palais} onClick={()=>setPalais(false)}>{tr?'Standart · 8':'Standard · 8'}</button>
   <button type="button" aria-pressed={palais} onClick={()=>{setPalais(true);if(active>=6)setActive(0)}}>Votre Palais · 6</button>
  </div>
  <div className={styles.tabs}>
   <button type="button" aria-pressed={!full} onClick={()=>{setFull(false);setActive(0)}}>{tr?'Tek etiket':'Single label'}</button>
   <button type="button" aria-pressed={full} onClick={()=>setFull(true)}>{tr?'Tüm sayfa':'Full sheet'}</button>
  </div>
  <div className={styles.editor}>
   {full&&<label>{tr?'Düzenlenecek not':'Select a note'}
    <select value={index} onChange={e=>setActive(Number(e.target.value))}>
     {items.map((item,i)=><option key={i} value={i}>{i+1} · {item.message.slice(0,28)||(tr?'Boş':'Empty')}{item.message.length>28?'…':''}</option>)}
    </select>
   </label>}
   <label>{tr?'Etiket yazısı':'Label text'} · {messages[index].length}/120
    <textarea rows={3} maxLength={120} value={messages[index]} placeholder={tr?'Notunuzu buraya yazın':'Write your note here'}
     onChange={e=>setMessages(messages.map((text,i)=>i===index?e.target.value:text))}/>
   </label>
   <small>{tr?'Bu deneme siparişleri değiştirmez.':'This test does not change orders.'}</small>
   {items[index].message&&<NoteProof kind={items[index].kind} message={items[index].message}/>}
  </div>
  {missing>=0?<p role="status">{tr?full?(missing+1)+'. notu doldurun.':'PDF için bir not yazın.':full?'Fill in note '+(missing+1)+'.':'Enter a note to download.'}</p>:null}
  <div hidden={missing>=0}><BoxBatch key={String(palais)+String(full)} items={items} palais={palais} sample/></div>
 </details>;
}
