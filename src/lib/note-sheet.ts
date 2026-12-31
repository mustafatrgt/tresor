import {PDFDocument,PrintScaling} from 'pdf-lib';
import {templates} from './note-layout';

const mm=72/25.4;
const dpi=360;
const sheetWidth=210*mm, sheetHeight=332*mm;

export async function noteSheet(palais:boolean,slot:number,png:string,copies=1,first=1){
 return noteRows(palais,slot,Array.from({length:copies},(_,i)=>({png,box:i+first})));
}

export async function noteRows(palais:boolean,slot:number,labels:{png:string;box:number}[]){
 const count=palais?6:8;
 if(!labels.length||!Number.isInteger(slot)||slot<1||slot>count)throw new RangeError('Invalid label');
 const field=templates[palais?'palais':'fiesta'];
 const width=field.width/2,height=field.height/2;
 const doc=await PDFDocument.create();
 doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
 // One opaque image per sheet, as in the approved Epson L3252 proofs.
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(sheetWidth*dpi/72);
 canvas.height=Math.ceil(sheetHeight*dpi/72);
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas unavailable');
 try{
  ctx.setTransform(canvas.width/sheetWidth,0,0,canvas.height/sheetHeight,0,0);
  ctx.imageSmoothingQuality='high';
  for(let offset=0;offset<labels.length+slot-1;offset+=count){
   ctx.fillStyle='white';
   ctx.fillRect(0,0,sheetWidth,sheetHeight);
   for(let i=0;i<count;i++){
    const label=labels[offset+i-slot+1];
    if(!label)continue;
    const image=new Image();
    image.src=label.png;
    await image.decode();
    const row=palais?i:Math.floor(i/4);
    const cx=(palais?105:8.1706+46.1647/2+49.1647*(i%4))*mm;
    // Palais proof 03: 8–13 mm correction by physical row, even on partially used sheets.
    const cy=(palais?29+41.7143/2+44.7143*row+8+row:24+140.4745/2+143.4745*row)*mm;
    ctx.save();
    ctx.translate(cx,cy);
    if(!palais)ctx.rotate(Math.PI/2);
    ctx.drawImage(image,-width/2,-height/2,width,height);
    ctx.restore();
    if(!palais){
     ctx.fillStyle='black';
     ctx.font='7px Helvetica, Arial, sans-serif';
     ctx.textAlign='center';
     ctx.fillText(String(label.box),cx,(row===0?21:312)*mm);
    }
   }
   const png=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG failed')),'image/png'));
   const sheet=await doc.embedPng(await png.arrayBuffer());
   await sheet.embed();
   doc.addPage([sheetWidth,sheetHeight]).drawImage(sheet,{x:0,y:0,width:sheetWidth,height:sheetHeight});
  }
  return await doc.save();
 }finally{
  canvas.width=canvas.height=0;
 }
}
