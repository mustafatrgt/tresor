'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {drawNote,layoutNote,loadNoteFont,savedNote,templates,type Template} from '@/lib/note-layout';

type Props={first?:number;quantity?:number;kind:Template;message:string;admin?:boolean;snapshot?:unknown};
export function NoteProof({kind,message,admin=false,first=1,quantity=1,snapshot}:Props){
 const tr=useLocale()==='tr';
 const canvas=useRef<HTMLCanvasElement>(null);
 const [size,setSize]=useState(0);
 const [slot,setSlot]=useState(1);
 const [busy,setBusy]=useState(false);
 const [failed,setFailed]=useState(false);
 const saved=savedNote(snapshot,message);
 const template=saved?.kind??kind;
 const {width,height}=templates[template];
 const palais=template==='palais';
 const count=palais?6:8;
 async function download(){
  if(!canvas.current||busy)return;
  setBusy(true);
  setFailed(false);
  try{
   const png=canvas.current.toDataURL();
   const {noteSheet}=await import('@/lib/note-sheet');
   const bytes=await noteSheet(palais,slot,png,quantity,first);
   const link=document.createElement('a');
   link.href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
   link.download='Tresor-210x332-'+count+'-'+slot+'.pdf';
   link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }catch{setFailed(true)}finally{setBusy(false)}
 }
 useEffect(()=>{
  let cancelled=false;
  void loadNoteFont(message).then(()=>{
   const ctx=canvas.current?.getContext('2d');
   if(cancelled||!ctx)return;
   const layout=savedNote(snapshot,message)??layoutNote(ctx,kind,message);
   ctx.setTransform(ctx.canvas.width/width,0,0,6,0,0);
   ctx.clearRect(0,0,width,height);
   drawNote(ctx,layout,width/2,height/2);
   setSize(layout.size);
  });
  return ()=>{cancelled=true};
 },[kind,message,snapshot,width,height]);
 return <figure className="note-proof">
  <figcaption>{admin?(saved?(tr?'Siparişte kaydedilen düzen':'Saved layout'):(tr?'Yeniden oluşturulan düzen':'Reconstructed layout')):(tr?'Not önizlemesi':'Note preview')}</figcaption>
  <canvas ref={canvas} width={Math.round(width*6)} height={height*6} role="img" aria-label={message}/>
  {admin&&size>0&&template!=='card'&&<>
   <small>{tr?'Lora İtalik · Ortalı':'Lora Italic · Centered'} · {size/2} pt · 210 × 332 mm · {count} {tr?'etiket':'labels'}</small>
  {palais&&<small>{tr?'Baskı çıktısında renkli şerit üstte kalmalı.':'The colour strip should be at the top of the printed sheet.'}</small>}
   <label className="note-measure">
    {tr?'Etiket konumu':'Label position'}
    <select disabled={busy} value={slot} onChange={e=>setSlot(Number(e.target.value))}>
     {Array.from({length:count},(_,i)=><option key={i} value={i+1}>{i+1} · {tr?'Sıra':'Row'} {palais?i+1:1+Math.floor(i/4)} {!palais&&((tr?' · Sütun ':' · Column ')+(1+i%4))}</option>)}
    </select>
   </label>
   <button type="button" className="button" disabled={busy} onClick={download}>{busy?(tr?'Hazırlanıyor…':'Preparing…'):tr?'Baskıya hazır PDF indir':'Download print-ready PDF'}</button>
   <small>{tr?'Gerçek boyutta (%100) yazdırın. Sayfaya sığdır seçeneğini kapatın.':'Print at actual size (100%). Disable fit to page.'}</small>
   {failed&&<small role="alert">{tr?'PDF oluşturulamadı. Tekrar deneyin.':'Could not generate PDF. Try again.'}</small>}
  </>}
 </figure>;
}
