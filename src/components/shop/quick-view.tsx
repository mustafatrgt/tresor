'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link,usePathname} from '@/i18n/navigation';
import {productHref} from '@/lib/product-path';
import {money} from '@/lib/catalog';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useDelivery} from './delivery-provider';
import {DeliverySelector} from './delivery-selector';
import {FavoriteButton} from './favorites-provider';
import {ProductVisual} from './product-visual';
import {PriceTag,ProductBadges} from './merch';

// One shared dialog for the whole page, opened from any product card.
const Context=createContext<((productId:string)=>void)|null>(null);
export function useQuickView(){const open=useContext(Context);if(!open)throw new Error('QuickViewProvider is required');return open;}

export function QuickViewProvider({children}:{children:React.ReactNode}){
 const pathname=usePathname();
 // Tied to the page it was opened on, like the bag panel, so navigation always closes it.
 const [state,setState]=useState<{id:string;path:string}|null>(null);
 const productId=state&&state.path===pathname?state.id:null;
 return <Context.Provider value={id=>setState({id,path:pathname})}>{children}<QuickView productId={productId} close={()=>setState(null)}/></Context.Provider>;
}

function QuickView({productId,close}:{productId:string|null;close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const element=dialog.current;if(!element)return;
  if(productId&&!element.open)element.showModal();else if(!productId&&element.open)element.close();
 },[productId]);
 return <dialog ref={dialog} className="quick-view" aria-labelledby="quick-view-title" onClose={close} onClick={event=>{if(event.target===event.currentTarget)close();}}>
  {productId&&<QuickViewBody key={productId} productId={productId} close={close}/>}
 </dialog>;
}

function QuickViewBody({productId,close}:{productId:string;close:()=>void}){
 const {catalogue,add,ready}=useCart(),delivery=useDelivery();
 const t=useTranslations('QuickView'),s=useTranslations('Shop'),p=useTranslations('Products'),o=useTranslations('Occasions'),locale=useLocale();
 const [quantity,setQuantity]=useState(1);
 const product=catalogue.find(item=>item.id===productId);
 if(!product)return null;
 const name=p.raw(`${product.id}.name`) as string;
 const canBuy=product.price!==null;
 return <div className="quick-view-inner">
  <button type="button" className="icon-button quick-view-close" onClick={close} aria-label={t('close')}><Icon name="close"/></button>
  <div className="quick-view-image"><ProductVisual image={product.image} name={name} sizes="(max-width: 699px) 92vw, 380px"/></div>
  <div className="quick-view-info">
   {product.occasion&&<p className="product-card-occasion">{o(product.occasion)}</p>}
   <h2 id="quick-view-title">{name}</h2>
   <ProductBadges product={product}/>
   <PriceTag product={product} className="price-tag quick-view-price"/>
   <p className="quick-view-summary">{p.raw(`${product.id}.summary`)}</p>
   {canBuy&&<>
    {!delivery.complete&&<><p className="quick-view-delivery-hint">{t('deliveryFirst')}</p><DeliverySelector/></>}
    <div className="quick-view-buy">
     <label className="quantity-select"><span className="sr-only">{s('quantity')}</span><select value={quantity} onChange={event=>setQuantity(Number(event.target.value))}>{Array.from({length:20},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label>
     <button type="button" className="button bag-button" disabled={!ready||!delivery.ready||!delivery.complete} onClick={()=>{add({productId:product.id,quantity,message:''});close();}}><Icon name="bag"/>{s('add')} · {money(product.price!*quantity,locale)}</button>
    </div>
   </>}
   <div className="quick-view-links">{canBuy&&<FavoriteButton productId={product.id} name={name} withLabel/>}<Link href={productHref(product,locale)} className="text-link" onClick={close}>{t('details')}<Icon name="arrow" width={16} height={16}/></Link></div>
  </div>
 </div>;
}
