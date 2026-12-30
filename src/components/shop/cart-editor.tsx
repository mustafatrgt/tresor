'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocale,useTranslations} from 'next-intl';
import type {CartItem} from '@/types/shop';
import {readPhotos,removePhotos} from '@/lib/cart-photos';
import {storeCrops,type Crop,type Photos} from '@/lib/palais-photos';
import {layoutNote,loadNoteFont} from '@/lib/note-layout';
import {useCart} from './cart-provider';
import {boxKind} from './box-kind';
import {NoteProof} from './note-proof';
import {PalaisPhotos} from './palais-photos';

export function CartEditor({item}:{item:CartItem}){
 const {bag}=useCart();
 const tr=useLocale()==='tr';
 const [draft,setDraft]=useState<CartItem|null>(null);
 const product=bag.find(p=>p.id===item.productId);
 if(!product||product.kind==='addon')return null;
 const kind=boxKind(product.mainProductId??product.id);
 const photos=boxKind(product.id)==='palais';
 return <>
  <button type="button" className="cart-edit-link" onClick={()=>setDraft(item)}>
   {photos?(tr?'Notu ve fotoğrafları düzenle':'Edit note and photos'):(tr?'Hediye notunu düzenle':'Edit gift note')}
  </button>
  {draft&&createPortal(<Editor item={draft} kind={kind} photosEnabled={photos} close={()=>setDraft(null)}/>,document.body)}
 </>;
}

function Editor({item,kind,photosEnabled,close}:{item:CartItem;kind:ReturnType<typeof boxKind>;photosEnabled:boolean;close:()=>void}){
 const {personalize}=useCart();
 const tr=useLocale()==='tr', t=useTranslations('Products');
 const dialog=useRef<HTMLDialogElement>(null),title=useId();
 const originals=useRef(new Map<Crop,string>());
 const [message,setMessage]=useState(item.message);
 const [photos,setPhotos]=useState<Photos>([null,null,null,null]);
 const [loading,setLoading]=useState(!!item.photoKey),[missing,setMissing]=useState(false);
 const [busy,setBusy]=useState(false),[saving,setSaving]=useState(false);
 const [error,setError]=useState(false),[one,setOne]=useState(true);
 const [confirmed,setConfirmed]=useState(false);
 useEffect(()=>{
  const el=dialog.current!;
  el.showModal();
  let cancelled=false;
  async function restore(key:string){
   const raw=await readPhotos(key);
   if(!raw)throw Error();
   const data:(string|null)[]=JSON.parse(raw);
   const restored=await Promise.all(data.map(async value=>{
    if(!value)return null;
    const image=new Image();
    image.src='data:image/jpeg;base64,'+value;
    await image.decode();
    const crop={image,x:50,y:50,zoom:100};
    originals.current.set(crop,value);
    return crop;
   }));
   if(!cancelled)setPhotos(restored);
  }
  if(item.photoKey)void restore(item.photoKey).catch(()=>{if(!cancelled)setMissing(true)})
   .finally(()=>{if(!cancelled)setLoading(false)});
  return ()=>{cancelled=true;el.close()};
 },[item.photoKey]);
 const count=photos.filter(Boolean).length;
 const ask=photosEnabled&&count<4&&(count>0||!!item.photoKey);
 async function save(){
  setSaving(true);setError(false);
  let photoKey:string|undefined;
  try{
   let noteLayout;
   if(message.trim()){
    await loadNoteFont(message);
    noteLayout=layoutNote(document.createElement('canvas').getContext('2d')!,kind??'card',message);
   }
   photoKey=photosEnabled?await storeCrops(photos,originals.current):item.photoKey;
   personalize(item,{message,noteLayout,photoKey},one);
  }catch{
   if(photoKey&&photoKey!==item.photoKey)await removePhotos(photoKey);
   setError(true);setSaving(false);return;
  }
  close();
 }
 return <dialog className="photo-confirm cart-editor" ref={dialog} aria-labelledby={title}
  onCancel={e=>{e.preventDefault();if(!saving)close()}}>
  <h3 id={title}>{t.raw(item.productId+'.name')}</h3>
  {item.quantity>1&&<label>{tr?'Değişiklikleri uygula':'Apply changes to'}
   <select value={one?'one':'all'} disabled={saving} onChange={e=>setOne(e.target.value==='one')}>
    <option value="one">{tr?'Yalnızca bir kutuya':'One box only'}</option>
    <option value="all">{tr?'Bu satırdaki tüm kutulara':'All boxes in this row'} ({item.quantity})</option>
   </select>
  </label>}
  <label>{tr?'Hediye notu':'Gift note'}
   <textarea maxLength={120} rows={3} value={message} disabled={saving} onChange={e=>setMessage(e.target.value)}/>
  </label>
  {message.trim()&&<NoteProof kind={kind??'card'} message={message}/>}
  {loading?<p role="status">{tr?'Fotoğraflar yükleniyor…':'Loading photos…'}</p>:photosEnabled&&<>
   {missing&&<p role="alert">{tr?'Önceki fotoğraflar açılamadı. Tekrar yükleyebilir veya fotoğrafsız devam edebilirsiniz.':'Previous photos unavailable. Upload again or continue without photos.'}</p>}
   <PalaisPhotos photos={photos} change={next=>{setPhotos(next);setConfirmed(false)}} busy={busy||saving} setBusy={setBusy}/>
   {ask&&<label className="cart-edit-confirm"><input type="checkbox" checked={confirmed} disabled={saving} onChange={e=>setConfirmed(e.target.checked)}/>
    {count?(tr?count+' fotoğrafla devam etmeyi onaylıyorum.':'Confirm selection ('+count+'/4)'):(tr?'Fotoğrafsız devam etmeyi onaylıyorum.':'Confirm without photos')}
   </label>}
  </>}
  {error&&<p role="alert">{tr?'Kaydedilemedi. Sepeti ve tarayıcıdaki boş alanı kontrol edip tekrar deneyin.':'Unable to save. Check your cart and browser storage.'}</p>}
  <button type="button" className="button" disabled={loading||busy||saving||(ask&&!confirmed)} onClick={save}>{tr?'Değişiklikleri kaydet':'Save changes'}</button>
  <button type="button" className="text-link" disabled={saving} onClick={close}>{tr?'Vazgeç':'Cancel'}</button>
 </dialog>;
}
