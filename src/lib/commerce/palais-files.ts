import 'server-only';
import {maxCropChars} from '../box-limits';
import type {Json} from '@/types/database';
import {boxKind} from '@/components/shop/box-kind';

export async function palaisFiles(items:Json,form:FormData,products:readonly {id:string;mainProductId?:string}[]){
 const files:Record<string,(string|null)[]>={};
 let bytes=0;
 if(!Array.isArray(items))return files;
 for(const line of items){
  if(!line||typeof line!=='object'||Array.isArray(line)||!('photoKey' in line))continue;
  const key=line.photoKey;
  if(typeof line.productId!=='string'||boxKind(products.find(p=>p.id===line.productId)?.mainProductId??line.productId)!=='palais'||typeof key!=='string'||
     !/^palais-[0-9a-f-]{36}$/.test(key)||files[key])throw Error();
  const raw=form.get(key);
  if(typeof raw!=='string'||(bytes+=raw.length)>3600000)throw Error();
  const photos:unknown=JSON.parse(raw);
  if(!Array.isArray(photos)||photos.length!==4||!photos.some(Boolean))throw Error();
  const sharp=(await import('sharp')).default;
  files[key]=[];
  for(const photo of photos){
   if(photo===null){files[key].push(null);continue;}
   if(typeof photo!=='string'||!photo.startsWith('/9j/')||photo.length>800000)throw Error();
   const image=sharp(Buffer.from(photo,'base64'),{limitInputPixels:640*640});
   const meta=await image.metadata();
   if(meta.format!=='jpeg'||meta.width!==640||meta.height!==640)throw Error();
   // Re-encoding can enlarge a JPEG. Check the actual database payload as well.
   let encoded='';
   for(const quality of [92,86,80,74,66,55,42,30,20]){
    encoded=(await image.clone().jpeg({quality}).toBuffer()).toString('base64');
    if(encoded.length<=maxCropChars)break;
   }
   if(encoded.length>maxCropChars)throw Error();
   files[key].push(encoded);
  }
 }
 return files;
}
