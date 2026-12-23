import type * as T from 'three';

// Coordinates are relative to the 2100px inside print shared by the boxes.
export function createBoxNote(dolce:boolean,kaleido=false){
 const width=dolce?458:470
let paint=(_value:string)=>{void _value}
function lid(tex:T.Texture){
 const original=tex.image as HTMLImageElement,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 canvas.width=2100;canvas.height=Math.round(2100*original.height/original.width)
 ctx.drawImage(original,0,0,canvas.width,canvas.height)
 const clean=ctx.getImageData(800,1007,500,170)
 tex.image=canvas
 paint=(value:string)=>{
 ctx.putImageData(clean,800,1007)
 let lines:string[]=[],size=kaleido?66:dolce?70:67

 for(;size>=10;size--){
 ctx.font='italic '+size+'px Georgia,serif'
 lines=[]
 for(const para of value.trim().split('\n')){
 let line=''
 for(const word of para.split(/\s+/)){
 if(line&&ctx.measureText(line+' '+word).width>width){lines.push(line);line=''}
 if(line)line+=' '
 for(const ch of word){if(ctx.measureText(line+ch).width>width){lines.push(line);line=''}line+=ch}
 }
 lines.push(line)
 }
 if(kaleido){
  if(lines.length*size*1.2<=146 && (size<=40 || lines.length<=value.trim().split('\n').length))break
 }else if(lines.length*size*1.15<=152)break
 }
 ctx.fillStyle=dolce?'#67132b':'#59182b';ctx.textAlign='center';ctx.textBaseline='middle'
 if(size>=10) lines.forEach((line,i)=>ctx.fillText(line,1050,(dolce?1092:1090)+(i-(lines.length-1)/2)*size*(kaleido?1.2:1.15),width))

 tex.needsUpdate=true
 }
 paint(current)
}
let current=''
return {lid,write(value:string){current=value;paint(value)}}
}
