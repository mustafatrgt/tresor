// Keep cropped images out of the cart JSON and never send them before checkout.
const storeName='crops';
const lifetime=7*24*60*60*1000;
const validKey=(key:string)=>/^palais-[0-9a-f-]{36}$/.test(key);
type Entry={raw:string;expires:number};

async function transact<T>(mode:IDBTransactionMode,run:(store:IDBObjectStore)=>IDBRequest<T>){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const open=indexedDB.open('tresor-cart-photos',1);
  open.onupgradeneeded=()=>open.result.createObjectStore(storeName).createIndex('expires','expires');
  open.onsuccess=()=>resolve(open.result);
  open.onerror=()=>reject(open.error);
 });
 try{
  return await new Promise<T>((resolve,reject)=>{
   const tx=db.transaction(storeName,mode);
   const request=run(tx.objectStore(storeName));
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=()=>reject(tx.error);
  });
 }finally{db.close()}
}

function validCrops(raw:string){
 try{
  const images:unknown=JSON.parse(raw);
  return Array.isArray(images)&&images.length===4&&images.some(Boolean)&&
   images.every(image=>image===null||(typeof image==='string'&&image.startsWith('/9j/')));
 }catch{return false}
}

export async function savePhotos(key:string,raw:string){
 if(!validKey(key)||!validCrops(raw))throw Error('Invalid window photos');
 await transact('readwrite',store=>store.put({raw,expires:Date.now()+lifetime},key));
}

export async function removePhotos(key:string){
 if(!validKey(key))return;
 try{sessionStorage.removeItem(key)}catch{}
 await transact('readwrite',store=>store.delete(key)).catch(()=>{});
}

export async function readPhotos(key:string):Promise<string|null>{
 if(!validKey(key))return null;
 try{
  const entry:Entry|undefined=await transact('readonly',store=>store.get(key));
  if(entry)return entry.expires>Date.now()&&validCrops(entry.raw)?entry.raw:null;
 }catch{}
 // Upgrade carts created before cross-tab storage, only in the original tab.
 try{
  const legacy=sessionStorage.getItem(key);
  if(!legacy||!validCrops(legacy))return null;
  try{
   await savePhotos(key,legacy);
   sessionStorage.removeItem(key);
   localStorage.setItem('tresor-photo-upgrade',key);
  }catch{ /* Keep the original usable if storage is full. */ }
  return legacy;
 }catch{return null}
}

export function purgeExpiredPhotos(){
 return transact('readwrite',store=>{
  const cursor=store.index('expires').openKeyCursor(IDBKeyRange.upperBound(Date.now()));
  cursor.onsuccess=()=>{
   const row=cursor.result;
   if(row){store.delete(row.primaryKey);row.continue()}
  };
  return cursor;
 }).catch(()=>{});
}
