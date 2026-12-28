import type * as T from 'three';
import {drawLid,layoutNote,loadNoteFont} from '@/lib/note-layout';

export function createBoxNote(dolce:boolean,kaleido=false){
 const kind=kaleido?'kaleido':dolce?'dolce':'fiesta';
 let current='';
 let paint=()=>{};
 function lid(tex:T.Texture){
  const original=tex.image as HTMLImageElement,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!;
  canvas.width=2100;canvas.height=Math.round(2100*original.height/original.width);
  ctx.drawImage(original,0,0,canvas.width,canvas.height);
  const clean=ctx.getImageData(800,1007,500,170);
  tex.image=canvas;
  paint=()=>{
   ctx.putImageData(clean,800,1007);
   drawLid(ctx,layoutNote(ctx,kind,current),1050,dolce?1092:1090,dolce?458:470);
   tex.needsUpdate=true;
  };
  paint();
 }
 return {lid,write(value:string){current=value;paint();void loadNoteFont(value).then(()=>paint());}};
}
