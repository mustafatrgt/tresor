'use client';
import {useEffect, useRef, useState} from 'react';
import {useLocale} from 'next-intl';
import styles from './photo-samples.module.css';
import {windowSize, type Crop} from '@/lib/palais-photos';

const mm=72/25.4;
const bleed=2*mm;
const side=windowSize+2*bleed;
const initial={zoom:100,x:50,y:50};

function paint(canvas:HTMLCanvasElement,c:Crop){
 const ctx=canvas.getContext('2d')!;
 const w=c.image.naturalWidth,h=c.image.naturalHeight;
 const size=Math.min(w,h)*100/c.zoom;
 ctx.fillStyle='white';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(c.image,(w-size)*c.x/100,(h-size)*c.y/100,size,size,0,0,canvas.width,canvas.height);
}

function Preview({crop}:{crop:Crop}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{if(ref.current)paint(ref.current,crop)},[crop]);
 return <div className={styles.arch}><canvas ref={ref} width={500} height={500} style={{width:side/windowSize*100+'%'}}/></div>;
}

const papers=[
 {name:'A4',width:297,height:210,cols:4},
 {name:'A5',width:148,height:210,cols:2},
 {name:'13×18 cm',width:130,height:180,cols:2},
 {name:'5×7 in',width:127,height:177.8,cols:2},
 {name:'10×15 cm',width:100,height:150,cols:1},
 {name:'4×6 in',width:101.6,height:152.4,cols:1}
];
type Paper=typeof papers[number];
function pageCount(count:number,paper:Paper){
 return Math.ceil(count/(paper.cols===1?2:4));
}

async function download(photos:(Crop|null)[],paper:Paper){
 const {PDFDocument,PrintScaling,grayscale}=await import('pdf-lib');
 const doc=await PDFDocument.create();
 doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
 const pages=Array.from({length:pageCount(photos.filter(Boolean).length,paper)},
  ()=>doc.addPage([paper.width*mm,paper.height*mm]));
 const left=paper.cols===4?10:(paper.width-57-(paper.cols-1)*60)/2;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=900;
 const r=windowSize/2;
 let position=0;
 for(const [i,crop] of photos.entries()){
  if(!crop)continue;
  paint(canvas,crop);
  const photo=await doc.embedJpg(canvas.toDataURL('image/jpeg',.96));
  const page=pages[paper.cols===1?Math.floor(position/2):0];
  const row=Math.floor(position/paper.cols)%2;
  const x=(left+2+position%paper.cols*60)*mm;
  const y=page.getHeight()-(12+row*64)*mm-windowSize;
  position++;
  page.drawImage(photo,{x:x-bleed,y:y-bleed,width:side,height:side});
  const path='M0 '+windowSize+' V'+r+' A'+r+' '+r+' 0 0 1 '+windowSize+' '+r+' V'+windowSize+' Z';
  for(const [borderWidth,shade] of [[.65,1],[.3,.18]]){
   page.drawSvgPath(path,{x,y:y+windowSize,borderWidth,borderColor:grayscale(shade)});
  }
  page.drawText(String(i+1),{x:x+r-2,y:y-6*mm,size:8});
 }
 const url=URL.createObjectURL(new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'}));
 const link=document.createElement('a');
 link.href=url;link.download='Tresor-Votre-Palais-'+paper.name.replace(/ /g,'')+'.pdf';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}

async function readPhoto(file:File){
 async function decode(blob:Blob){
  const image=new Image(),url=URL.createObjectURL(blob);
  try{
   image.src=url;
   await image.decode();
   return image;
  }finally{URL.revokeObjectURL(url)}
 }
 if(file.type==='image/svg+xml'||/\.svgz?$/i.test(file.name))throw Error();
 try{return await decode(file)}
 catch{
  const {heicTo,isHeic}=await import('heic-to/csp');
  if(!await isHeic(file))throw Error();
  return decode(await heicTo({blob:file,type:'image/jpeg',quality:.96}));
 }
}

export function PhotoSamples({standalone=false}:{standalone?:boolean}){
 const tr=useLocale()==='tr';
 const [photos,setPhotos]=useState<(Crop|null)[]>([null,null,null,null]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const count=photos.filter(Boolean).length;
 const [paper,setPaper]=useState(papers[0]);
 const total=pageCount(count,paper);
 function drop(e:React.DragEvent,index?:number){
  e.preventDefault();
  e.stopPropagation();
  if(busy)return;
  const files=Array.from(e.dataTransfer.files);
  if(!files.length){setError(tr?'Finder’dan fotoğraf dosyasını sürükleyin.':'Drag an image file from Finder.');return}
  void add(files,files.length===1?index:undefined);
 }
 async function add(files:File[],index?:number){
  if(!files.length)return;
  setError('');
  if(index===undefined&&files.length>4-count){
   setError(tr?'Bir kutuya en fazla 4 fotoğraf ekleyebilirsiniz.':'Up to 4 photos per box.');return;
  }
  setBusy(true);
  try{
   const next=photos.slice();
   for(const file of files){
    next[index??next.indexOf(null)]={image:await readPhoto(file),...initial};
   }
   setPhotos(next);
  }catch{setError(tr?'Fotoğraf açılamadı. JPG, PNG, HEIC veya WebP deneyin.':'Cannot read photo. Try JPG, PNG, HEIC or WebP.')}
  finally{setBusy(false)}
 }
 function picker(title:string,index?:number,arch=false){
  return <label className={arch?styles.empty:styles.picker}>{arch?'+':title}<input type="file" aria-label={title} multiple={index===undefined} onChange={e=>{
   const files=Array.from(e.target.files??[]);e.target.value='';void add(files,index);
  }}/></label>;
 }
 function replace(i:number,c:Crop|null){setPhotos(photos.map((item,j)=>i===j?c:item))}
 return <details open={standalone||undefined} className={styles.sample} id="fotograf-deneme">
  <summary>Votre Palais · {tr?'Fotoğraf baskı denemesi':'Photo print test'}</summary>
  <fieldset disabled={busy} onDragOver={e=>e.preventDefault()} onDrop={e=>drop(e)}>
   <p>{tr?'1–4 fotoğraf seçin. Fotoğraflar bu cihazda işlenir ve siparişlere kaydedilmez.':'Select 1–4 photos. Processing is local and does not change orders.'}</p>
   <div className={styles.drop}>{busy?(tr?'Hazırlanıyor…':'Processing…'):tr?'Finder’dan fotoğrafları buraya veya tek bir fotoğrafı istediğiniz pencereye sürükleyin.':'Drop photos here or drag one onto a window.'}</div>
   {count<4&&picker(tr?'Fotoğraf seç':'Choose photos')}
   {error&&<p role="alert">{error}</p>}
   <div className={styles.grid}>
    {photos.map((c,i)=><section key={i} onDrop={e=>drop(e,i)}>
     <strong>{i+1}. {tr?'pencere':'window'}</strong>
     {c?<Preview crop={c}/>:picker((i+1)+(tr?'. pencereye fotoğraf ekle':'. add photo'),i,true)}
     {picker(c?(tr?'Değiştir':'Replace'):(tr?'Ekle':'Add'),i)}
     {c&&<>
      {(['zoom','x','y'] as const).map((key,k)=><label key={key}>{(tr?['Yakınlaştır','Yatay','Dikey']:['Zoom','Horizontal','Vertical'])[k]} · {c[key]}%
       <input type="range" min={k?0:100} max={k?100:300} value={c[key]} onChange={e=>replace(i,{...c,[key]:Number(e.target.value)})}/>
      </label>)}
      <button type="button" onClick={()=>replace(i,{...c,...initial})}>{tr?'Ortala':'Reset'}</button>
      <button type="button" onClick={()=>replace(i,null)}>{tr?'Kaldır':'Remove'}</button>
     </>}
    </section>)}
   </div>
   <label className={styles.paper}>{tr?'Kâğıt boyutu':'Paper size'}
    <select value={paper.name} onChange={e=>setPaper(papers[e.target.selectedIndex])}>
     {papers.map(p=><option key={p.name} value={p.name}>{p.name} · {p.width} × {p.height} mm</option>)}
    </select>
   </label>
   <p aria-live="polite">{paper.width>paper.height?(tr?'Yatay':'Landscape'):(tr?'Dikey':'Portrait')} · {total} {tr?'sayfa':'page(s)'} · {tr?'%100 ölçek':'100% scale'}
    {total>1&&<strong> · {tr?'İki yaprak yükleyin.':'Load two sheets.'}</strong>}
   </p>
   <p>{tr?'Yazıcıda aynı ölçüyü seçin. Sayfaya sığdırmayı kapatın. 53 × 53 mm kemerin çizgisinden kesin. Dıştaki 2 mm taşma payıdır.':'Match the printer size and disable fit to page. Cut along the 53 × 53 mm arch. Includes 2 mm bleed.'}</p>
   <button type="button" className={styles.save} disabled={!count} onClick={async()=>{
    setError('');setBusy(true);
    try{await download(photos,paper)}catch{setError(tr?'PDF hazırlanamadı. Tekrar deneyin.':'PDF failed. Try again.')}finally{setBusy(false)}
   }}>{busy?'…':tr?paper.name+' PDF indir':'Download '+paper.name+' PDF'} · {count}/4</button>

  </fieldset>
 </details>;
}
