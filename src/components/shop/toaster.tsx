'use client';
import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {useAutoDismiss,useToast,type Toast} from '@/components/ui/toast-provider';
import {useCart} from './cart-provider';

/** Short confirmations ("Added to your bag", "Added to favourites") shown in the corner of the screen. */
export function Toaster(){
 const {toasts}=useToast();
 return <div className="toast-region" role="status" aria-live="polite">{toasts.map(toast=><ToastCard key={toast.id} toast={toast}/>)}</div>;
}

function ToastCard({toast}:{toast:Toast}){
 const {dismiss}=useToast(),{openDrawer}=useCart(),t=useTranslations('Toast');
 const [hovered,setHovered]=useState(false),[focused,setFocused]=useState(false);
 useAutoDismiss(toast.id,dismiss,hovered||focused);
 const detail=toast.count>1?t('items',{count:toast.count}):toast.detail;
 return <div className="toast" data-key={toast.key} onPointerEnter={()=>setHovered(true)} onPointerLeave={()=>setHovered(false)} onFocus={()=>setFocused(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false);}}>
  <span className="toast-icon" aria-hidden="true"><Icon name={toast.key==='favorite'?'heart':'check'} fill={toast.key==='favorite'&&toast.action?'currentColor':'none'}/></span>
  <div className="toast-body"><strong>{toast.title}</strong>{detail&&<span>{detail}</span>}
   {toast.action?.kind==='bag'&&<button type="button" className="toast-action" onClick={()=>{dismiss(toast.id);openDrawer();}}>{t('viewBag')}</button>}
   {toast.action?.kind==='link'&&<Link href={toast.action.href} className="toast-action" onClick={()=>dismiss(toast.id)}>{t('viewFavorites')}</Link>}
  </div>
  <button type="button" className="toast-close" aria-label={t('close')} onClick={()=>dismiss(toast.id)}><Icon name="close" width={16} height={16}/></button>
 </div>;
}
