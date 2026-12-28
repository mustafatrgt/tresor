import {PDFDocument,grayscale} from 'pdf-lib';
import {windowSize} from './palais-photos';

export async function palaisSheet(images:(string|null)[],copies=1,first=1){
 return photoRows(Array.from({length:copies},(_,i)=>({images,box:i+first})));
}

export async function photoRows(rows:{images:(string|null)[];box:number}[]){
 const doc=await PDFDocument.create();
 const mm=72/25.4;
 const pages=Array.from({length:Math.ceil(rows.length/3)},()=>doc.addPage([297*mm,210*mm]));
 for(const [row,{images,box}] of rows.entries()){
  const page=pages[Math.floor(row/3)];
  const margin=10*mm;
  const y=page.getHeight()-margin-windowSize-(row%3)*63*mm;
  let column=0;
  for(const [i,data] of images.entries()){
   if(!data)continue;
   const x=margin+column++*(windowSize+3*mm);
   const photo=await doc.embedJpg(data);
   page.drawImage(photo,{x,y,width:windowSize,height:windowSize});
   const r=windowSize/2;
   page.drawSvgPath('M0 '+windowSize+' V'+r+' A'+r+' '+r+' 0 0 1 '+windowSize+' '+r+' V'+windowSize+' Z',
     {x,y:y+windowSize,borderColor:grayscale(.65),borderWidth:.3});
   page.drawText(box+' / '+(i+1),{x:x+r-9,y:y-11,size:8});
  }
 }
 return doc.save();
}
