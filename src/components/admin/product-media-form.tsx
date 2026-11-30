'use client';
import Image from 'next/image';
import {useActionState,useEffect,useState} from 'react';
import {useTranslations} from 'next-intl';
import {updateProductMedia} from '@/app/[locale]/panel/urunler/[id]/gorseller/actions';
export function ProductMediaForm({id,expected}:{id:string;expected:string[]}){
 const t=useTranslations('ProductMedia');const [state,action,pending]=useActionState(updateProductMedia,{message:'',ok:false});
 const [previews,setPreviews]=useState<{url:string;name:string}[]>([]),[error,setError]=useState('');
 useEffect(()=>()=>previews.forEach(file=>URL.revokeObjectURL(file.url)),[previews]);
 return <form action={action} className="product-media-form"><input type="hidden" name="id" value={id}/><input type="hidden" name="expected" value={JSON.stringify(expected)}/><h2>{t('upload')}</h2><p>{t('hint')}</p><label className="field">{t('choose')}<input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required disabled={pending} onChange={event=>{const files=Array.from(event.target.files??[]);setError('');if(files.length>5||files.some(file=>file.size>10*1024*1024)||files.reduce((sum,file)=>sum+file.size,0)>20*1024*1024){setError(t('limits'));event.target.value='';setPreviews([]);return;}setPreviews(files.map(file=>({url:URL.createObjectURL(file),name:file.name})));}}/></label><small>{t('limits')}</small>{previews.length>0&&<div className="product-media-previews">{previews.map((file,index)=><figure key={file.url}><div><Image src={file.url} alt={file.name} fill unoptimized sizes="200px"/></div><figcaption>{index===0?t('cover'):t('photo',{number:index+1})}</figcaption></figure>)}</div>}<label className="product-media-confirm"><input name="confirm" type="checkbox" required disabled={pending}/><span>{t('confirm')}</span></label><button className="button" disabled={pending||!previews.length}>{t(pending?'saving':'save')}</button>{error&&<p role="alert" className="notice">{error}</p>}{state.message&&<p role={state.ok?'status':'alert'} className="notice">{state.message}</p>}</form>;
}
