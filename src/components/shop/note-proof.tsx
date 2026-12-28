'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from 'next-intl';
import {drawNote,layoutNote,loadNoteFont,savedNote,templates,type Template} from '@/lib/note-layout';

type Props={kind:Template;message:string;admin?:boolean;snapshot?:unknown};
export function NoteProof({kind,message,admin=false,snapshot}:Props){
 const tr=useLocale()==='tr';
 const canvas=useRef<HTMLCanvasElement>(null);
 const [size,setSize]=useState(0);
 const [mm,setMm]=useState('');
 const heightMm=Number(mm.replace(',','.'));
 const saved=savedNote(snapshot,message);
 const {width,height}=templates[saved?.kind??kind];
 useEffect(()=>{
  let cancelled=false;
  void loadNoteFont(message).then(()=>{
   const ctx=canvas.current?.getContext('2d');
   if(cancelled||!ctx)return;
   const layout=savedNote(snapshot,message)??layoutNote(ctx,kind,message);
   ctx.setTransform(2,0,0,2,0,0);
   ctx.clearRect(0,0,width,height);
   drawNote(ctx,layout,width/2,height/2);
   setSize(layout.size);
  });
  return ()=>{cancelled=true};
 },[kind,message,snapshot,width,height]);
 return <figure className="note-proof">
  <figcaption>{admin?(saved?(tr?'Siparişte kaydedilen düzen':'Saved layout'):(tr?'Yeniden oluşturulan düzen':'Reconstructed layout')):(tr?'Not önizlemesi':'Note preview')}</figcaption>
  <canvas ref={canvas} width={width*2} height={height*2} role="img" aria-label={message}/>
  {admin&&size>0&&<>
   <small>{tr?'Lora İtalik · Ortalı':'Lora Italic · Centered'} · {tr?'Yazı boyutu / alan yüksekliği':'Font size / field height'} {Math.round(size/height*100)}%</small>
   <label className="note-measure">
    {tr?'Kutudaki yazı alanının yüksekliği (mm)':'Note field height (mm)'}
    <input type="text" inputMode="decimal" placeholder="mm" maxLength={6} value={mm} onChange={e=>setMm(e.target.value)}/>
   </label>
   {mm&&<output>{heightMm>0&&heightMm<=1000
    ? (heightMm*size/height*72/25.4).toLocaleString(tr?'tr-TR':'en-GB',{maximumFractionDigits:1})+(tr?' punto · yaklaşık':' pt · approximate')
    : tr?'Geçerli bir ölçü girin.':'Enter a valid measurement.'}</output>}
  </>}
 </figure>;
}
