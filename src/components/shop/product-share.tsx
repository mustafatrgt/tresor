'use client';
import {useState, useSyncExternalStore} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

const never = () => () => {};
/** Whether the device has its own share sheet (phones); false on the server so the markup matches. */
const useNativeShare = () => useSyncExternalStore(never, () => typeof navigator.share === 'function', () => false);

/**
 * Share the product: WhatsApp, e-mail, copy the link and, on phones, the device's own share sheet. Each is a round
 * button with a label for screen readers; copying swaps its icon for a tick for a moment.
 */
export function ProductShare({name}:{name:string}){
 const t=useTranslations('Shop'),native=useNativeShare();
 const [status,setStatus]=useState<'idle'|'copied'|'failed'>('idle');
 const url=()=>window.location.href.split('#')[0];
 async function copy(){
  try{await navigator.clipboard.writeText(url());setStatus('copied');window.setTimeout(()=>setStatus('idle'),2400);}catch{setStatus('failed');}
 }
 async function more(){try{await navigator.share({title:name,url:url()});}catch{/* The shopper closed the share sheet. */}}
 return <div className="product-share" role="group" aria-label={t('share')}>
  <span className="product-share-label" aria-hidden="true">{t('share')}</span>
  <button type="button" className="share-button" onClick={()=>window.open(`https://wa.me/?text=${encodeURIComponent(`${name} — ${url()}`)}`,'_blank','noopener')} aria-label={t('shareWhatsapp')} title={t('shareWhatsapp')}><Icon name="whatsapp"/></button>
  <button type="button" className="share-button" onClick={()=>{window.location.href=`mailto:?subject=${encodeURIComponent(name)}&body=${encodeURIComponent(url())}`;}} aria-label={t('shareEmail')} title={t('shareEmail')}><Icon name="mail"/></button>
  <button type="button" className="share-button" data-done={status==='copied'?'':undefined} onClick={copy} aria-label={t('copyLink')} title={t('copyLink')}><Icon name={status==='copied'?'check':'link'}/></button>
  {native&&<button type="button" className="share-button" onClick={more} aria-label={t('shareMore')} title={t('shareMore')}><Icon name="share"/></button>}
  <span className="product-share-status" role="status">{status==='copied'?t('linkCopied'):status==='failed'?t('linkFailed'):null}</span>
 </div>;
}
