'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocale} from 'next-intl';
import type {BoxScene} from '../admin/box-mockup/scene';
import styles from './fiesta.module.css';

export function FiestaPreview({message,writing}:{message:string;writing:boolean}){
 const tr=useLocale()==='tr';
 const [visible,setVisible]=useState(writing);
 const [desktop,setDesktop]=useState<HTMLElement|null>(null);
 const [failed,setFailed]=useState(false);
 const [filled,setFilled]=useState(true);
 const canvas=useRef<HTMLCanvasElement>(null);
 const scene=useRef<BoxScene|null>(null);
 const model=useRef<ReturnType<typeof import('./fiesta-model').createFiesta>|null>(null);
 const latest=useRef(message);
 useEffect(()=>{
  const query=matchMedia('(min-width:900px)');
  const sync=()=>setDesktop(query.matches?document.getElementById('fiesta-stage'):null);
  sync();query.addEventListener('change',sync);return ()=>query.removeEventListener('change',sync);
 },[]);
 useEffect(()=>{latest.current=message;model.current?.write(message)},[message]);
 useEffect(()=>{
  if(!visible)return;
  let stopped=false;

  Promise.all([import('../admin/box-mockup/scene'),import('./fiesta-model')]).then(([{createBoxScene},{createFiesta}])=>{
   if(stopped||!canvas.current)return;
   const preview=createFiesta();model.current=preview;preview.write(latest.current);
   scene.current=createBoxScene(canvas.current,{preview,model:'kaleido',insert:'fiesta',insideUrl:'/fiesta/ic.webp',outsideUrl:'/fiesta/dis.webp',portionUrl:'/fiesta/porsiyon.webp',separatorUrl:'/fiesta/ayirici.webp',background:'#f4ebdc',onFold(){},onReady(){if(!stopped)scene.current?.preset('open')}});
  }).catch(()=>{if(!stopped)setFailed(true)});
  return ()=>{stopped=true;scene.current?.dispose();scene.current=null;model.current?.dispose();model.current=null};
 },[visible,desktop]);
 function show(){
  if(!visible){setFailed(false);setFilled(true)}setVisible(true);scene.current?.preset('open');
  if(!desktop)canvas.current?.scrollIntoView({block:'center'});
 }
 const box=visible?<div className={styles.box}>
 {failed?<p>{tr?'3D görünüm açılamadı. Notunu yine de ekleyebilirsin.':'3D unavailable. You can still add your note.'}</p>:<>
 <canvas ref={canvas} aria-label={tr?'Fiesta kutusu':'Fiesta box'}/>
 <div className={styles.controls}>
 <button type="button" onClick={show}>{tr?'Açık':'Open'}</button>
 <button type="button" onClick={()=>scene.current?.preset('top')}>{tr?'Üstten':'Top'}</button>
 <button type="button" onClick={()=>scene.current?.preset('closed')}>{tr?'Kapalı':'Closed'}</button>
 <button type="button" onClick={()=>{model.current?.show(!filled);setFilled(!filled)}}>{filled?(tr?'Tatlıları gizle':'Hide desserts'):(tr?'Tatlıları göster':'Show desserts')}</button>
 </div></>}
 <button type="button" onClick={()=>setVisible(false)}>{tr?'Fotoğraflara dön':'Back to photos'}</button>
 </div>:null;
 return <>
 {desktop?createPortal(box,desktop):box}
 <div className={styles.controls}>
 {!visible&&<button type="button" onClick={show}>{tr?'Kutuyu 360° keşfet':'Explore in 360°'}</button>}
 {writing&&visible&&!failed&&<button type="button" onClick={()=>scene.current?.focusNote()}>{tr?'Notu yakından gör':'View note'}</button>}
 {writing&&<button type="button" onClick={show}>{tr?'Hediyemi önizle':'Preview my gift'}</button>}
 </div>
 {visible&&writing&&message.trim().split('\n').length>12&&<small>{tr?'Notun görünmesi için satır sayısını azalt.':'Use fewer lines for the preview.'}</small>}
 </>;
}
