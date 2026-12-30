'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocale} from 'next-intl';
import type {BoxScene} from '../admin/box-mockup/scene';
import type {createPalais} from './palais-desserts';
import styles from './fiesta.module.css';

type View=Parameters<BoxScene['palaisView']>[0]|'note';

export function PalaisPreview({message,writing,photos,inline}:{inline?:boolean;message:string;writing:boolean;photos:import('@/lib/palais-photos').Photos}){
 const tr=useLocale()==='tr';
 const [visible,setVisible]=useState(writing);
 const [desktop,setDesktop]=useState<HTMLElement|null>(null);
 const [failed,setFailed]=useState(false);
 const [covers,setCovers]=useState(false);
 const [spin,setSpin]=useState(false);
 const [view,setView]=useState<View>(writing?'note':'general');
 const [edited,setEdited]=useState(message);
 if(edited!==message){
  setEdited(message);
  setView('note');
  setSpin(false);
  setVisible(true);
 }
 const [wasWriting,setWasWriting]=useState(writing);
 if(wasWriting!==writing){
  setWasWriting(writing);
  if(writing){setView('note');setVisible(true);setSpin(false)}
 }
 const [previous,setPrevious]=useState(photos);
 if(previous!==photos){
  setPrevious(photos);setSpin(false);setView('open');setVisible(true);
 }
 const canvas=useRef<HTMLCanvasElement>(null);
 const scene=useRef<BoxScene|null>(null);
 const model=useRef<ReturnType<typeof createPalais>|null>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const query=matchMedia('(min-width:900px)');
  const sync=()=>setDesktop(query.matches&&!inline?document.getElementById('box-stage'):null);
  sync();query.addEventListener('change',sync);return ()=>query.removeEventListener('change',sync);
 },[inline]);
 useEffect(()=>{
  if(!visible)return;
  let stopped=false;
  Promise.all([import('../admin/box-mockup/scene'),import('./palais-desserts')]).then(([{createBoxScene},{createPalais}])=>{
   if(stopped||!canvas.current)return;
   const palaisPreview=createPalais();
   model.current=palaisPreview;
   scene.current=createBoxScene(canvas.current,{
    palaisPreview,model:'palais',outsideUrl:'/palais/dis.webp',coverUrl:'/palais/kapak.webp',
    cakeBoxUrl:'/palais/kutu.webp',background:'#f3eadc',onFold(){},
    onReady(){if(!stopped)setReady(true)}
   });
  }).catch(()=>{if(!stopped)setFailed(true)});
  return ()=>{
   stopped=true;setReady(false);scene.current?.dispose();scene.current=null;
   model.current?.dispose();model.current=null;
  };
 },[visible,desktop]);
 useEffect(()=>{if(ready)model.current?.setPhotos(photos)},[ready,photos]);
 useEffect(()=>{if(ready)model.current?.write(message)},[ready,message]);
 useEffect(()=>{if(ready)model.current?.covers(covers)},[ready,covers]);
 useEffect(()=>{if(ready)scene.current?.setSpin(spin)},[ready,spin]);
 useEffect(()=>{
  const box=scene.current;
  if(!ready||!box)return;
  if(view==='note'){
   box.palaisView('open');
   const timer=setTimeout(()=>box.focusNote(),760);
   return ()=>clearTimeout(timer);
  }
  box.palaisView(view);
 },[ready,view]);
 function choose(next:View){
  if(next===view&&ready){
   if(next==='note')scene.current?.focusNote();
   else scene.current?.palaisView(next);
  }
  setSpin(false);setView(next);setVisible(true);
  if(!desktop)canvas.current?.scrollIntoView({block:'center'});
 }
 const open=view==='open'||view==='note';
 const flavors=tr?['Fıstık','Kakao','Çilek','Yaban mersini','Çikolata']:['Pistachio','Cocoa','Strawberry','Blueberry','Chocolate'];
 const box=visible?<div className={styles.box}>
 {failed?<p>{tr?'3D görünüm açılamadı. Notunu yine de ekleyebilirsin.':'3D unavailable. You can still add your note.'}</p>:<>
 <canvas ref={canvas} aria-label={tr?'Votre Palais kutusu':'Votre Palais box'}/>
 <div className={styles.controls}>
 <button type="button" onClick={()=>setSpin(!spin)}>{spin?(tr?'Durdur':'Stop'):(tr?'360° döndür':'Spin 360°')}</button>
 <button type="button" onClick={()=>choose('general')}>{tr?'Genel görünüm':'Overview'}</button>
 <button type="button" onClick={()=>choose('front')}>{tr?'Ön cephe':'Front'}</button>
 <button type="button" onClick={()=>choose('top')}>{tr?'Üstten':'Top'}</button>
 <button type="button" onClick={()=>choose('rear')}>{tr?'Arka cephe':'Back'}</button>
 <button type="button" onClick={()=>choose(open?'rear':'open')}>{open?(tr?'Pencereleri kapat':'Close windows'):(tr?'Pencereleri aç':'Open windows')}</button>
 <button type="button" onClick={()=>setCovers(!covers)}>{covers?(tr?'Şeffaf kapakları gizle':'Hide clear lids'):(tr?'Şeffaf kapakları göster':'Show clear lids')}</button>
 </div>
 <div className={styles.controls}>{flavors.map((name,i)=><button type="button" key={name} onClick={()=>choose(4-i)}>{name}</button>)}</div>
 </>}
 <button type="button" onClick={()=>{setVisible(false);setSpin(false)}}>{tr?'Fotoğraflara dön':'Back to photos'}</button>
 </div>:null;
 return <>
 {desktop?createPortal(box,desktop):box}
 <div className={styles.controls}>
 {!visible&&<button type="button" onClick={()=>choose('general')}>{tr?'Kutuyu 360° keşfet':'Explore in 360°'}</button>}
 {writing&&visible&&!failed&&<button type="button" onClick={()=>choose('note')}>{tr?'Notu yakından gör':'View note'}</button>}
 {writing&&<button type="button" onClick={()=>choose('open')}>{tr?'Hediyemi önizle':'Preview my gift'}</button>}
 </div>
 {writing&&message.trim().split('\n').length>12&&<small>{tr?'Notun sığması için satır sayısını azalt.':'Use fewer lines for the preview.'}</small>}
 </>;
}
