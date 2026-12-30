'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocale} from 'next-intl';
import type {BoxScene} from '../admin/box-mockup/scene';
import styles from './fiesta.module.css';

export function BoxPreview({kind,message,writing,inline}:{inline?:boolean;kind:"kaleido"|"dolce"|"fiesta";message:string;writing:boolean}){
 const tr=useLocale()==='tr';
 const [visible,setVisible]=useState(writing);
 const [desktop,setDesktop]=useState<HTMLElement|null>(null);
 const [failed,setFailed]=useState(false);
 const [filled,setFilled]=useState(true);
 const canvas=useRef<HTMLCanvasElement>(null);
 const scene=useRef<BoxScene|null>(null);
 const model=useRef<ReturnType<typeof import('./fiesta-model').createFiesta>|null>(null);
 const latest=useRef(message);
 const zoom=useRef(kind!=='fiesta' && writing);
 const folder='/'+kind+'/';
 useEffect(()=>{
  const query=matchMedia('(min-width:900px)');
  const sync=()=>setDesktop(query.matches&&!inline?document.getElementById('box-stage'):null);
  sync();query.addEventListener('change',sync);return ()=>query.removeEventListener('change',sync);
 },[inline]);
 useEffect(()=>{if(kind!=='fiesta' && message!==latest.current && !zoom.current){
   zoom.current=true;scene.current?.focusNote();
  }
  latest.current=message;model.current?.write(message)},[message,kind]);
 useEffect(()=>{
  if(!visible)return;
  let stopped=false;

  Promise.all([import('../admin/box-mockup/scene'),kind==='kaleido'?import('./kaleido-model').then(m=>m.createKaleido):kind==='dolce'?import('./dolce-model').then(m=>m.createDolce):import('./fiesta-model').then(m=>m.createFiesta)]).then(([{createBoxScene},createModel])=>{
   if(stopped||!canvas.current)return;
   const preview=createModel();model.current=preview;preview.write(latest.current);
   scene.current=createBoxScene(canvas.current,{preview,model:'kaleido',insert:kind,insideUrl:folder+'ic.webp',outsideUrl:folder+'dis.webp',portionUrl:kind==='kaleido'?undefined:folder+'porsiyon.webp',separatorUrl:folder+'ayirici.webp',background:'#f4ebdc',onFold(){},onReady(){if(!stopped){if(zoom.current)scene.current?.focusNote();else scene.current?.preset('open')}}});
  }).catch(()=>{if(!stopped)setFailed(true)});
  return ()=>{stopped=true;scene.current?.dispose();scene.current=null;model.current?.dispose();model.current=null};
 },[visible,desktop,kind,folder]);
 function show(){
  zoom.current=false;
  if(!visible){setFailed(false);setFilled(true)}setVisible(true);scene.current?.preset('open');
  if(!desktop)canvas.current?.scrollIntoView({block:'center'});
 }
 function closeUp(view:'detail'|'tray'){
  zoom.current=false;
  scene.current?.focusDesserts(view);
  if(!desktop)canvas.current?.scrollIntoView({block:'center'});
 }
 const box=visible?<div className={styles.box}>
 {failed?<p>{tr?'3D görünüm açılamadı. Notunu yine de ekleyebilirsin.':'3D unavailable. You can still add your note.'}</p>:<>
 <canvas ref={canvas} aria-label={(kind==='kaleido'?'Kaleido':kind==='dolce'?'Dolce':'Fiesta')+(tr?' kutusu':' box')}/>
 <div className={styles.controls}>
 <button type="button" onClick={show}>{tr?'Açık':'Open'}</button>
 <button type="button" onClick={()=>{zoom.current=false;if(kind==='kaleido')scene.current?.focusDesserts('over');else scene.current?.preset('top')}}>{tr?'Üstten':'Top'}</button>
 <button type="button" onClick={()=>{zoom.current=false;scene.current?.preset('closed')}}>{tr?'Kapalı':'Closed'}</button>
 {kind==='kaleido'&&<>
 <button type="button" onClick={()=>closeUp('detail')}>{tr?'Tatlılara yaklaş':'Dessert close-up'}</button>
 <button type="button" onClick={()=>closeUp('tray')}>{tr?'Porsiyon kutuları':'Individual trays'}</button>
 </>}
 <button type="button" onClick={()=>{model.current?.show(!filled);setFilled(!filled)}}>{filled?(tr?'Tatlıları gizle':'Hide desserts'):(tr?'Tatlıları göster':'Show desserts')}</button>
 </div></>}
 <button type="button" onClick={()=>setVisible(false)}>{tr?'Fotoğraflara dön':'Back to photos'}</button>
 </div>:null;
 return <>
 {desktop?createPortal(box,desktop):box}
 <div className={styles.controls}>
 {!visible&&<button type="button" onClick={show}>{tr?'Kutuyu 360° keşfet':'Explore in 360°'}</button>}
 {writing&&visible&&!failed&&<button type="button" onClick={()=>{zoom.current=true;scene.current?.focusNote();if(!desktop)canvas.current?.scrollIntoView({block:'center'})}}>{tr?'Notu yakından gör':'View note'}</button>}
 {writing&&<button type="button" onClick={show}>{tr?'Hediyemi önizle':'Preview my gift'}</button>}
 </div>
 {visible&&writing&&message.trim().split('\n').length>12&&<small>{tr?'Notun görünmesi için satır sayısını azalt.':'Use fewer lines for the preview.'}</small>}
 </>;
}
