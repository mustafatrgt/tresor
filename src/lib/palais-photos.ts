import {savePhotos} from './cart-photos';
// Reading order on the unfolded print, coordinates in points from the lower left.
export const windows=[[291.26,264.04],[715.05,264.04],[55.73,36.6],[950.57,36.6]] as const;
export const windowSize=53*72/25.4;
export type Crop={image:HTMLImageElement;zoom:number;x:number;y:number};
export type Photos=(Crop|null)[];
export function renderWindow(ctx:CanvasRenderingContext2D,crop:Crop,size:number){
 const {image,zoom,x,y}=crop;
 const scale=size*zoom/100/Math.min(image.naturalWidth,image.naturalHeight);
 const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
 ctx.save();
 ctx.beginPath();ctx.moveTo(0,size);ctx.lineTo(0,size/2);
 ctx.arc(size/2,size/2,size/2,Math.PI,2*Math.PI);
 ctx.lineTo(size,size);ctx.closePath();ctx.clip();
 ctx.fillStyle='#faedcb';ctx.fillRect(0,0,size,size);
 ctx.drawImage(image,(size-width)*x/100,(size-height)*y/100,width,height);
 ctx.restore();
}
export async function storeCrops(photos:Photos){
 if(!photos.some(Boolean))return;
 const key='palais-'+crypto.randomUUID();
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=640;
 const ctx=canvas.getContext('2d')!;
 const data=photos.map(crop=>{
  if(!crop)return null;
  ctx.fillStyle='white';ctx.fillRect(0,0,640,640);
  renderWindow(ctx,crop,640);
  return canvas.toDataURL('image/jpeg',0.91).split(',')[1];
 });
 await savePhotos(key,JSON.stringify(data));
 return key;
}
