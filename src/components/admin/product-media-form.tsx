'use client';
import Image from 'next/image';
import {useActionState,useEffect,useState} from 'react';
import {useTranslations} from 'next-intl';
import {updateProductMedia} from '@/app/[locale]/panel/urunler/[id]/gorseller/actions';
import styles from './product-media.module.css';
export function ProductMediaForm({id,expected,hasExisting}:{id:string;expected:string[];hasExisting:boolean}){
 const t=useTranslations('ProductMedia');
 const [previews,setPreviews]=useState<{url:string;name:string}[]>([]),[error,setError]=useState('');
 const [state,action,pending]=useActionState(async(previous:{message:string;ok:boolean},form:FormData)=>{const result=await updateProductMedia(previous,form);if(result.ok)setPreviews([]);return result;},{message:'',ok:false});
 useEffect(()=>()=>previews.forEach(file=>URL.revokeObjectURL(file.url)),[previews]);
 return <form action={action} className={styles.form}>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="expected" value={JSON.stringify(expected)}/>
  <h2>{t('upload')}</h2><p className={styles.hint}>{t('hint')}</p>
  <label className={styles.uploadArea} data-disabled={pending}>
   <input className={styles.fileInput} type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required disabled={pending} aria-describedby="photo-file-hint" onChange={event=>{
    const files=Array.from(event.target.files??[]);setError('');
    if(files.length>5||files.some(file=>file.size>10*1024*1024)||files.reduce((sum,file)=>sum+file.size,0)>20*1024*1024){setError(t('limits'));event.target.value='';setPreviews([]);return;}
    setPreviews(files.map(file=>({url:URL.createObjectURL(file),name:file.name})));
   }}/>
   <svg className={styles.uploadIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V3m-4 4 4-4 4 4M4 14v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/></svg>
   <span className={styles.choose}>{t(previews.length?'changeSelection':'choose')}</span>
   <span id="photo-file-hint" className={styles.fileHint}>{t('fileTypes')}<br/>{t('fileSize')}</span>
  </label>
  {previews.length>0&&<div className={styles.previews}>{previews.map((file,index)=><figure key={file.url}><div className={styles.previewImage}><Image src={file.url} alt={file.name} fill unoptimized sizes="160px"/></div><figcaption>{index===0?t('cover'):t('photo',{number:index+1})}</figcaption></figure>)}</div>}
  <div className={styles.footer}>
   {hasExisting?<label className={styles.confirm}><input name="confirm" type="checkbox" required disabled={pending}/><span>{t('confirm')}</span></label>:<input type="hidden" name="confirm" value="on"/>}
   <button className="button" disabled={pending||!previews.length}>{t(pending?'saving':'save')}</button>
  </div>
  {error&&<p role="alert" className={styles.feedback}>{error}</p>}
  {state.message&&<p role={state.ok?'status':'alert'} className={styles.feedback}>{state.message}</p>}
 </form>;
}
