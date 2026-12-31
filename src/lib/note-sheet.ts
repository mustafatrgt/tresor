import {PDFDocument,degrees,StandardFonts} from 'pdf-lib';

import {templates} from './note-layout';

// PDF points, bottom-left origin. Labels are numbered left-to-right, then top-to-bottom.
export async function noteSheet(palais:boolean,slot:number,png:string,copies=1,first=1){
 return noteRows(palais,slot,Array.from({length:copies},(_,i)=>({png,box:i+first})));
}
export async function noteRows(palais:boolean,slot:number,labels:{png:string;box:number}[]){
 // Dimensions in mm relative to the printer's 210 × 332 trim rectangle.
 const mm=72/25.4;
 const count=palais?6:8;
 const field=templates[palais?'palais':'fiesta'];
 const width=field.width/2, height=field.height/2;
 if(!Number.isInteger(slot)||slot<1||slot>count)throw new RangeError('Invalid label');
 const doc=await PDFDocument.create();
 const font=await doc.embedFont(StandardFonts.Helvetica);
 for(let offset=0;offset<labels.length+slot-1;offset+=count){
  const page=doc.addPage([210*mm,332*mm]);
  for(let i=0;i<count;i++){
   const label=labels[offset+i-slot+1];
   if(!label)continue;
   const image=await doc.embedPng(label.png);
   const row=palais?i:Math.floor(i/4);
   const cx=(palais?105:8.1706+46.1647/2+49.1647*(i%4))*mm;
   const cy=(332-(palais?29+41.7143/2+44.7143*row:24+140.4745/2+143.4745*row))*mm;
   // Print only the note. No borders on the pre-cut stock.
   if(palais)page.drawImage(image,{x:cx-width/2,y:cy-height/2,width,height});
   else page.drawImage(image,{x:cx-height/2,y:cy+width/2,width,height,rotate:degrees(-90)});
   // Box numbers stay in the waste margin, outside the stickers.
   const number=String(label.box);
   const x=palais?cx-width/2:cx-font.widthOfTextAtSize(number,7)/2;
   const y=palais?cy-41.7143*mm/2-6.5:(row===0?311:20)*mm;
   page.drawText(number,{font,x,y,size:7});
  }
 }
 return doc.save();
}
