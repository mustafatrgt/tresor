'use client';
import {BulkOrder} from './bulk-order';
import {remainingBoxes} from '@/lib/box-limits';
import {removePhotos} from '@/lib/cart-photos';
import {PalaisPhotos} from './palais-photos';
import {storeCrops,type Photos} from '@/lib/palais-photos';
import {layoutNote,loadNoteFont} from '@/lib/note-layout';
import {NoteProof} from './note-proof';
import {boxKind} from '@/components/shop/box-kind';
import {PalaisPreview} from './palais-preview';
import {BoxPreview} from './fiesta-preview';
import {useLocale, useTranslations} from 'next-intl';
import {useId, useRef, useState, type ReactNode} from 'react';
import Image from 'next/image';
import {useSearchParams} from 'next/navigation';
import {money, productImageUrl, type Product} from '@/lib/catalog';
import {setCartId, setSaving, type ProductSet} from '@/lib/sets';
import {DeliverySelector} from './delivery-selector';
import {QuantityStepper} from './quantity-stepper';
import {useCart} from './cart-provider';
import {Icon} from '@/components/ui';
type Props = {quick?:{note:boolean;close:()=>void};product: Product; sets?: readonly ProductSet[]; addons?: readonly Product[]; initialSet?: string | null;
  /** Shown under the add-to-bag button (the same-day delivery note). */
  note?: ReactNode};

/**
 * What goes in the bag, in the order a buyer decides it: package, add-ons, an optional gift note, then quantity and the button.
 * The delivery area check comes after the button and does not block it: the full address is asked in the bag and at checkout.
 */
export function ProductOptions({product, sets = [], addons = [], initialSet = null, note, quick}: Props) {
  const t = useTranslations('Shop'); const u = useTranslations('Purchase'); const p = useTranslations('Products'); const locale = useLocale();
  const {add, ready, bag,items} = useCart();
  const remaining=remainingBoxes(product.id,items,bag);
  const kind=boxKind(product.mainProductId??product.id);
  const [quantity,setQuantity]=useState(1);
  const noteId=useId();
  const hintId=useId();
  const tr=locale==='tr';
  const [individual,setIndividual]=useState(false);
  const [index,setIndex]=useState(0);
  const separate=individual&&quantity>1&&!!kind;
  const active=separate?Math.min(index,quantity-1):0;
  const [drafts,setDrafts]=useState(()=>Array.from({length:20},()=>({
    message:'',writing:quick?.note??false,photos:[null,null,null,null] as Photos
  })));
  const {message,writing,photos}=drafts[active];
  function edit(patch:Partial<typeof drafts[number]>){
    setDrafts(old=>old.map((draft,i)=>i===active?{...draft,...patch}:draft));
  }
  const [setId, setSetId] = useState<string | null>(sets.some(set => !set.soldOut && set.id === initialSet) ? initialSet : null);
  const [extras, setExtras] = useState<string[]>([]);
  const chosen = sets.find(set => set.id === setId) ?? null;
  // Add-ons already inside the chosen set are not offered again.
  const offered = addons.filter(addon => !addon.soldOut && addon.price !== null && !chosen?.items.some(item => item.addonId === addon.id));
  const picked = offered.filter(addon => extras.includes(addon.id));
  const unavailable = product.soldOut || chosen?.soldOut;
  const soldLabel = locale==='tr'?'Geçici olarak tükendi':'Temporarily sold out';
  const unit = chosen ? chosen.price : product.price;
  const total = unit === null ? null : unit * quantity + picked.reduce((sum, addon) => sum + (addon.price ?? 0), 0);
  const toggle = (id: string) => setExtras(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);

  const [busy,setBusy]=useState(false),[photoError,setPhotoError]=useState(false);
  const [saving,setAdding]=useState(false);
  const confirmPhotos=useRef<HTMLDialogElement>(null);
  const photoCounts=drafts.slice(0,separate?quantity:1).map(draft=>draft.photos.filter(Boolean).length);
  const askAboutPhotos=kind==='palais'&&photoCounts.some(n=>n>0)&&photoCounts.some(n=>n<4);
  const buy = async (confirmed=false) => {
    if (unavailable || unit === null) return;
    if(saving||busy||quantity>remaining)return;
    if(askAboutPhotos&&!confirmed){
      confirmPhotos.current?.showModal();
      return;
    }
    setAdding(true);
    setPhotoError(false);
    const keys:string[]=[];
    const lines=[];
    try{
      for(const draft of drafts.slice(0,separate?quantity:1)){
        const photoKey=kind==='palais'?await storeCrops(draft.photos):undefined;
        if(photoKey)keys.push(photoKey);
        let noteLayout;
        if(draft.message.trim()){
          await loadNoteFont(draft.message);
          noteLayout=layoutNote(document.createElement('canvas').getContext('2d')!,kind??'card',draft.message);
        }
        lines.push({photoKey,noteLayout,productId:chosen?setCartId(chosen.id):product.id,
          quantity:separate?1:quantity,message:draft.message});
      }
    }catch{
      await Promise.all(keys.map(removePhotos));
      setPhotoError(true);return;
    }finally{setAdding(false)}
    lines.forEach((line,i)=>add(line,{product:product.id,notify:i===0}));
    for (const addon of picked) add({productId: addon.id, quantity: 1, message: ''}, {notify: false});
    setExtras([]);
    quick?.close();
  };
  return <div className="product-options">
    {sets.length > 0 && <fieldset className="package-picker">
      <legend>{u('packageTitle')}</legend>
      <label className="package-option">
        <input type="radio" name={`package-${product.id}`} checked={!chosen} onChange={() => setSetId(null)}/>
        <span className="package-copy"><strong>{u('packageOnly')}</strong><small>{p.raw(`${product.id}.name`)}</small></span>
        <span className="package-price">{product.price !== null && money(product.price, locale)}</span>
      </label>
      {sets.map(set => {
        const saving = setSaving(set, bag);
        return <label className="package-option" key={set.id}>
          <input type="radio" name={`package-${product.id}`} disabled={set.soldOut} checked={chosen?.id === set.id} onChange={() => setSetId(set.id)}/>
          <span className="package-copy"><strong>{p.raw(`${setCartId(set.id)}.name`)}</strong><small>{set.soldOut ? soldLabel : p.raw(`${setCartId(set.id)}.summary`)}</small></span>
          <span className="package-price">{saving && <s>{money(saving.parts, locale)}</s>}{money(set.price, locale)}{saving && <em>{u('packageSaving', {percent: saving.percent})}</em>}</span>
        </label>;
      })}
    </fieldset>}
    {offered.length > 0 && <fieldset className="addon-picker">
      <legend>{u('addonsTitle')}</legend>
      <p className="field-hint">{u('addonsHint')}</p>
      <div className="addon-grid">{offered.map(addon => <label className="addon-option" key={addon.id}>
        <input type="checkbox" checked={extras.includes(addon.id)} onChange={() => toggle(addon.id)}/>
        <span className="addon-thumb">{addon.image ? <Image src={productImageUrl(addon.image)} alt="" fill sizes="56px"/> : <Icon name="gift"/>}</span>
        <span className="addon-copy"><strong>{p.raw(`${addon.id}.name`)}</strong><small>+{money(addon.price ?? 0, locale)}</small></span>
      </label>)}</div>
    </fieldset>}
    {kind&&<fieldset className="box-personal" disabled={busy||saving}>
      <legend>{tr?'Kutu adedi':'Boxes'}</legend>
      <QuantityStepper max={remaining} value={quantity} onChange={n=>{setQuantity(n);setIndex(i=>Math.min(i,n-1))}} size="lg"/>
      {quantity>1&&<>
        <label><input type="checkbox" checked={individual} onChange={e=>{setIndividual(e.target.checked);setIndex(0)}}/>
          {kind==='palais'?(tr?'Her kutuya ayrı not ve fotoğraf ekle':'Use different notes and photos per box'):(tr?'Her kutuya ayrı not ekle':'Use different notes per box')}</label>
        {separate?<div>{drafts.slice(0,quantity).map((draft,i)=>
          <button type="button" key={i} aria-pressed={active===i} onClick={()=>setIndex(i)}>
            {tr?(i+1)+'. kutu':'Box '+(i+1)} · {draft.message.trim()?(tr?'Not var':'Note'):(tr?'Not yok':'No note')}
            {kind==='palais'&&' · '+draft.photos.filter(Boolean).length+'/4'}
          </button>)}</div>:<small>{tr?'İlk kutunun tasarımı tüm kutulara uygulanır.':'All boxes use the first design.'}</small>}
      </>}
    </fieldset>}
    {separate&&<strong aria-live="polite">{tr?(active+1)+'. kutuyu düzenliyorsunuz':'Editing box '+(active+1)}</strong>}
    {kind==='palais'&&<PalaisPhotos photos={photos} key={`photos-${active}`} change={photos=>edit({photos})} busy={busy||saving} setBusy={setBusy}/>}
    {photoError&&<p role="alert">{locale==='tr'?'Fotoğraf kaydedilemedi. Tarayıcıda yer açıp tekrar deneyin.':'Free up browser storage and try again.'}</p>}
    <div className="gift-note">
      {writing || message ? <label className="field">
        <span>{t('message')}</span>
        <textarea id={noteId} rows={3} maxLength={120} value={message} onChange={e => edit({message:e.target.value})} aria-describedby={hintId}/>
        <span className="field-hint" id={hintId}>{t('messageHint')} <span>{message.length}/120</span></span>
        <button type="button" className="gift-note-remove" onClick={() => {edit({message:'',writing:false});}}>{t('messageRemove')}</button>
      </label> : <button type="button" className="gift-note-toggle" onClick={() => edit({writing:true})}><Icon name="gift"/>{t('messageAdd')}<small>{t('messageHint')}</small></button>}
    </div>
    {message.trim()&&<NoteProof kind={kind??'card'} message={message}/>}
    {kind==='palais' ? <PalaisPreview inline={!!quick} key={`preview-${active}`} photos={photos} message={message} writing={writing}/> : kind && <BoxPreview inline={!!quick} kind={kind} key={writing ? "writing" : "browsing"} message={message} writing={writing}/>}
    {product.kind!=='addon'&&quantity>=remaining&&<BulkOrder remaining={remaining}/>}
    <div className={quick?"quick-view-buy purchase-row":"purchase-row"}>
      {!kind&&<QuantityStepper max={remaining} value={quantity} onChange={setQuantity} size="lg"/>}
      <button disabled={quantity>remaining || busy || saving || unavailable || !ready || total === null} className="button purchase-button" onClick={()=>void buy()}><Icon name="bag"/>{unavailable ? soldLabel : total === null ? t('pricePending') : <>{t('add')}<span className="purchase-total">{money(total, locale)}</span></>}</button>
    </div>
    {askAboutPhotos&&<dialog ref={confirmPhotos} className="photo-confirm" aria-labelledby={noteId+'-confirm'}
      onClose={event=>event.stopPropagation()} onCancel={event=>event.stopPropagation()}>
      <h3 id={noteId+'-confirm'}>{tr?'Fotoğraf seçiminizi onaylıyor musunuz?':'Confirm your photos?'}</h3>
      {photoCounts.map((count,i)=><p key={i}>
        {separate?(tr?(i+1)+'. kutu · ':'Box '+(i+1)+' · '):quantity>1?(tr?'Her kutuda ':'Each box · '):''}
        {tr?count+' fotoğraf':count+(count===1?' photo':' photos')}
        {count<4&&(tr?' · '+(4-count)+' pencere fotoğrafsız kalacak':' · '+(4-count)+' unfilled '+(count===3?'window':'windows'))}
      </p>)}
      <button type="button" className="button" onClick={()=>{confirmPhotos.current?.close();void buy(true)}}>
        {tr?'Onayla ve sepete ekle':'Confirm and add to bag'}
      </button>
      <button type="button" className="text-link" onClick={()=>confirmPhotos.current?.close()}>
        {tr?'Fotoğrafları düzenle':'Edit photos'}
      </button>
    </dialog>}
    {note}
    {!quick&&<DeliverySelector addressFields={false}/>}
  </div>;
}

/** Same as ProductOptions, with the set named in `?set=` chosen (links from the home page's set cards). */
export function ProductOptionsFromUrl(props: Omit<Props, 'initialSet'>) {
  return <ProductOptions {...props} initialSet={useSearchParams().get('set')}/>;
}
