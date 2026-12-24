'use client';
import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link,usePathname} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {money} from '@/lib/catalog';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {FavoriteButton} from './favorites-provider';
import {ProductVisual} from './product-visual';
import {PriceTag,ProductBadges} from './merch';
import {QuantityStepper} from './quantity-stepper';

// One shared dialog for the whole page, opened from any product card. `note` opens it with the gift message
// field ready to type in, for the card's "personal message" invitation.
const Context=createContext<((productId:string,options?:{note?:boolean})=>void)|null>(null);
export function useQuickView(){const open=useContext(Context);if(!open)throw new Error('QuickViewProvider is required');return open;}

export function QuickViewProvider({children}:{children:React.ReactNode}){
 const pathname=usePathname();
 // Tied to the page it was opened on, like the bag panel, so navigation always closes it.
 const [state,setState]=useState<{id:string;path:string;note:boolean}|null>(null);
 const productId=state&&state.path===pathname?state.id:null;
 return <Context.Provider value={(id,options)=>setState({id,path:pathname,note:options?.note??false})}>{children}<QuickView productId={productId} note={state?.note??false} close={()=>setState(null)}/></Context.Provider>;
}

function QuickView({productId,note,close}:{productId:string|null;note:boolean;close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const element=dialog.current;if(!element)return;
  // showModal() would focus the first control, the close button, and ring it. Focus goes to the product's name
  // instead, so a screen reader starts there without opening the mobile keyboard.
  if(productId&&!element.open){element.showModal();element.querySelector<HTMLElement>('#quick-view-title')?.focus({preventScroll:true});}else if(!productId&&element.open)element.close();
 },[productId,note]);
 return <dialog ref={dialog} className="quick-view" aria-labelledby="quick-view-title" onClose={close} onClick={event=>{if(event.target===event.currentTarget)close();}}>
  {productId&&<QuickViewBody key={`${productId}${note}`} productId={productId} note={note} close={close}/>}
 </dialog>;
}

function QuickViewBody({productId,note,close}:{productId:string;note:boolean;close:()=>void}){
 const {catalogue,add,ready}=useCart();
 const t=useTranslations('QuickView'),s=useTranslations('Shop'),p=useTranslations('Products'),o=useTranslations('Occasions'),locale=useLocale();
 const [quantity,setQuantity]=useState(1);
 const [message,setMessage]=useState(''),[writing,setWriting]=useState(note),noteId=useId(),hintId=useId();
 const product=catalogue.find(item=>item.id===productId);
 if(!product)return null;
 const name=p.raw(`${product.id}.name`) as string;
 const canBuy=product.price!==null;
 return <div className="quick-view-inner">
  <button type="button" className="round-button quick-view-close" onClick={close} aria-label={t('close')}><Icon name="close"/></button>
  <div className="quick-view-image"><ProductVisual image={product.image} name={name} sizes="(max-width: 699px) 92vw, 380px"/></div>
  <div className="quick-view-info">
   {product.occasion&&<p className="product-card-occasion">{o(product.occasion)}</p>}
   <h2 id="quick-view-title" tabIndex={-1}>{name}</h2>
   <ProductBadges product={product}/>
   <PriceTag product={product} className="price-tag quick-view-price"/>
   <p className="quick-view-summary">{p.raw(`${product.id}.summary`)}</p>
   <p className="quick-view-description">{p.raw(`${product.id}.description`)}</p>
   {canBuy&&<>
    <div className="gift-note">
     {writing||message?<label className="field">
      <span>{s('message')}</span>
      <textarea id={noteId} rows={3} maxLength={120} value={message} onChange={event=>setMessage(event.target.value)} aria-describedby={hintId}/>
      <span className="field-hint" id={hintId}>{s('messageHint')} <span>{message.length}/120</span></span>
      <button type="button" className="gift-note-remove" onClick={()=>{setMessage('');setWriting(false);}}>{s('messageRemove')}</button>
     </label>:<button type="button" className="gift-note-toggle" onClick={()=>setWriting(true)}><Icon name="gift"/>{s('messageAdd')}<small>{s('messageHint')}</small></button>}
    </div>
    <div className="quick-view-buy">
     <QuantityStepper value={quantity} onChange={setQuantity} size="lg"/>
     <button type="button" className="button purchase-button" disabled={!ready||product.soldOut} onClick={()=>{add({productId:product.id,quantity,message});close();}}><Icon name="bag"/>{product.soldOut?(locale==='tr'?'Geçici olarak tükendi':'Temporarily sold out'):s('add')}<span className="purchase-total">{money(product.price!*quantity,locale)}</span></button>
    </div>
   </>}
   <div className="quick-view-links">{canBuy&&<FavoriteButton productId={product.id} name={name} withLabel/>}<Link href={productHref(product,locale)} className="text-link" onClick={close}>{t('details')}<Icon name="arrow" width={16} height={16}/></Link></div>
  </div>
 </div>;
}
