import {maxCropChars} from './box-limits';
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
function encodeCrop(canvas:HTMLCanvasElement){
 for(const quality of [0.91,0.86,0.8,0.74,0.66,0.55,0.42,0.3,0.2]){
  const jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
  if(jpeg&&jpeg.length<=maxCropChars)return jpeg;
 }
 throw Error('Image too large');
}

// Older carts can contain larger crops. Re-encode only those, without recropping.
export async function checkoutCrops(raw:string){
 const photos:(string|null)[]=JSON.parse(raw);
 for(const [i,data] of photos.entries()){
  if(!data||data.length<=maxCropChars)continue;
  const image=new Image();
  image.src='data:image/jpeg;base64,'+data;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=640;
  canvas.getContext('2d')!.drawImage(image,0,0,640,640);
  photos[i]=encodeCrop(canvas);
 }
 return JSON.stringify(photos);
}

export async function storeCrops(photos:Photos, originals?:Map<Crop,string>){
 if(!photos.some(Boolean))return;
 const key='palais-'+crypto.randomUUID();
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=640;
 const ctx=canvas.getContext('2d')!;
 const data=photos.map(crop=>{
  if(!crop)return null;
  const original=originals?.get(crop);
  if(original)return original;
  ctx.fillStyle='white';ctx.fillRect(0,0,640,640);
  renderWindow(ctx,crop,640);
  return encodeCrop(canvas);
 });
 await savePhotos(key,JSON.stringify(data));
 return key;
}
