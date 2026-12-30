import {PDFDocument,grayscale,degrees} from 'pdf-lib';

import {templates} from './note-layout';

// PDF points, bottom-left origin. Labels are numbered left-to-right, then top-to-bottom.
export async function noteSheet(palais:boolean,slot:number,png:string,copies=1,first=1){
 return noteRows(palais,slot,Array.from({length:copies},(_,i)=>({png,box:i+first})));
}
export async function noteRows(palais:boolean,slot:number,labels:{png:string;box:number}[]){
 const textHeight=templates[palais?'palais':'fiesta'].height/2;
 const cols=palais?1:2, count=palais?6:8;
 if(!Number.isInteger(slot)||slot<1||slot>count)throw new RangeError('Invalid label');
 const doc=await PDFDocument.create();
 for(let offset=0;offset<labels.length+slot-1;offset+=count){
  const page=doc.addPage(palais?[595.2756,841.8898]:[841.8898,595.2756]);

  const mm=72/25.4;
  const width=(palais?200:142)*mm,height=(palais?44:48)*mm;
  for(let i=0;i<count;i++){
   const x=(palais?5:5.5+144*(i%cols))*mm;
   const y=(palais?246.5-48*i:156-50*Math.floor(i/cols))*mm;
   page.drawRectangle({x,y,width,height,borderWidth:0.35,borderColor:grayscale(.67)});
   const label=labels[offset+i-slot+1];
   if(!label)continue;
   const image=await doc.embedPng(label.png);
   // Keep the matching number off the label and clear of printer margins.
   if(palais)page.drawText(String(label.box),{x:x+3,y:y-8,size:7});
   else page.drawText(String(label.box),{
    x:i%2?x-4.9:x+width+4.9,y:i%2?y+height-5:y+5,
    rotate:degrees(i%2?-90:90),size:6
   });
   page.drawImage(image,{x:x+15,y:y+(height-textHeight)/2,width:width-30,height:textHeight});
  }
 }
 return doc.save();
}
