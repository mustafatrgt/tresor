import {PDFDocument,grayscale} from 'pdf-lib';
import {windowSize} from './palais-photos';

export async function palaisSheet(images:(string|null)[]){
 const doc=await PDFDocument.create();
 const page=doc.addPage([595.2756,841.8898]);
 for(const [i,data] of images.entries()){
  if(!data)continue;
  const x=116+(i%2)*207,y=570-Math.floor(i/2)*215;
  const photo=await doc.embedJpg(data);
  page.drawImage(photo,{x,y,width:windowSize,height:windowSize});
  const r=windowSize/2;
  page.drawSvgPath('M0 '+windowSize+' V'+r+' A'+r+' '+r+' 0 0 1 '+windowSize+' '+r+' V'+windowSize+' Z',
    {x,y:y+windowSize,borderColor:grayscale(.65),borderWidth:.3});
  page.drawText(['1','2','3','4'][i],{x:x+r-3,y:y-16,size:10});
 }
 return doc.save();
}
