'use client';
import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

/** Uses the phone's share sheet when there is one, otherwise copies the product link. */
export function ProductShare({name}:{name:string}){
 const t=useTranslations('Shop');
 const [status,setStatus]=useState<'idle'|'copied'|'failed'>('idle');
 async function share(){
  const url=window.location.href;
  if(navigator.share){try{await navigator.share({title:name,url});}catch{/* The shopper closed the share sheet. */}return;}
  try{await navigator.clipboard.writeText(url);setStatus('copied');}catch{setStatus('failed');}
 }
 return <div className="product-share"><button type="button" className="text-link" onClick={share}><Icon name="share" width={16} height={16}/>{t('share')}</button><span role="status">{status==='copied'?t('linkCopied'):status==='failed'?t('linkFailed'):null}</span></div>;
}
