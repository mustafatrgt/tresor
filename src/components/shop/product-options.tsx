'use client';
import {PalaisPhotos} from './palais-photos';
import {storeCrops,type Photos} from '@/lib/palais-photos';
import {layoutNote,loadNoteFont} from '@/lib/note-layout';
import {NoteProof} from './note-proof';
import {boxKind} from '@/components/shop/box-kind';
import {PalaisPreview} from './palais-preview';
import {BoxPreview} from './fiesta-preview';
import {useLocale, useTranslations} from 'next-intl';
import {useId, useState, type ReactNode} from 'react';
import Image from 'next/image';
import {useSearchParams} from 'next/navigation';
import {money, productImageUrl, type Product} from '@/lib/catalog';
import {setCartId, setSaving, type ProductSet} from '@/lib/sets';
import {DeliverySelector} from './delivery-selector';
import {QuantityStepper} from './quantity-stepper';
import {useCart} from './cart-provider';
import {Icon} from '@/components/ui';
type Props = {product: Product; sets?: readonly ProductSet[]; addons?: readonly Product[]; initialSet?: string | null;
  /** Shown under the add-to-bag button (the same-day delivery note). */
  note?: ReactNode};

/**
 * What goes in the bag, in the order a buyer decides it: package, add-ons, an optional gift note, then quantity and the button.
 * The delivery area check comes after the button and does not block it: the full address is asked in the bag and at checkout.
 */
export function ProductOptions({product, sets = [], addons = [], initialSet = null, note}: Props) {
  const t = useTranslations('Shop'); const u = useTranslations('Purchase'); const p = useTranslations('Products'); const locale = useLocale();
  const {add, ready, bag} = useCart();
  const kind=boxKind(product.id);
  const [message, setMessage] = useState(''); const [quantity, setQuantity] = useState(1); const [writing, setWriting] = useState(false); const noteId = useId();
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
  const [photos,setPhotos]=useState<Photos>([null,null,null,null]);
  const [busy,setBusy]=useState(false),[photoError,setPhotoError]=useState(false);
  const [saving,setAdding]=useState(false);
  const buy = async () => {
    if (unavailable || unit === null) return;
    if(saving||busy)return;
    let photoKey;
    setPhotoError(false);
    try{if(kind==='palais')photoKey=storeCrops(photos)}
    catch{setPhotoError(true);return}
    let noteLayout;
    if(message.trim()){
      setAdding(true);
      await loadNoteFont(message);
      noteLayout=layoutNote(document.createElement('canvas').getContext('2d')!,kind??'card',message);
      setAdding(false);
    }
    add({photoKey,noteLayout,productId: chosen ? setCartId(chosen.id) : product.id, quantity, message}, {product: product.id});
    for (const addon of picked) add({productId: addon.id, quantity: 1, message: ''}, {notify: false});
    setExtras([]);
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
    {kind==='palais'&&<PalaisPhotos photos={photos} change={setPhotos} busy={busy||saving} setBusy={setBusy}/>}
    {photoError&&<p role="alert">{locale==='tr'?'Fotoğraf kaydedilemedi. Tarayıcıda yer açıp tekrar deneyin.':'Free up browser storage and try again.'}</p>}
    <div className="gift-note">
      {writing || message ? <label className="field">
        <span>{t('message')}</span>
        <textarea id={noteId} rows={3} maxLength={120} value={message} onChange={e => setMessage(e.target.value)} aria-describedby="message-hint"/>
        <span className="field-hint" id="message-hint">{t('messageHint')} <span>{message.length}/120</span></span>
        <button type="button" className="gift-note-remove" onClick={() => {setMessage(''); setWriting(false);}}>{t('messageRemove')}</button>
      </label> : <button type="button" className="gift-note-toggle" onClick={() => setWriting(true)}><Icon name="gift"/>{t('messageAdd')}<small>{t('messageHint')}</small></button>}
    </div>
    {message.trim()&&<NoteProof kind={kind??'card'} message={message}/>}
    {kind==='palais' ? <PalaisPreview photos={photos} message={message} writing={writing}/> : kind && <BoxPreview kind={kind} key={writing ? "writing" : "browsing"} message={message} writing={writing}/>}
    <div className="purchase-row">
      <QuantityStepper value={quantity} onChange={setQuantity} size="lg"/>
      <button disabled={busy || saving || unavailable || !ready || total === null} className="button purchase-button" onClick={buy}><Icon name="bag"/>{unavailable ? soldLabel : total === null ? t('pricePending') : <>{t('add')}<span className="purchase-total">{money(total, locale)}</span></>}</button>
    </div>
    {note}
    <DeliverySelector addressFields={false}/>
  </div>;
}

/** Same as ProductOptions, with the set named in `?set=` chosen (links from the home page's set cards). */
export function ProductOptionsFromUrl(props: Omit<Props, 'initialSet'>) {
  return <ProductOptions {...props} initialSet={useSearchParams().get('set')}/>;
}
