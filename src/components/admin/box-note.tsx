'use client';
import {useRef,useState,useTransition} from 'react';
import {useLocale} from 'next-intl';
import {saveBoxNote} from '@/app/[locale]/panel/siparisler/actions';
import {NoteProof} from '@/components/shop/note-proof';
import type {Template} from '@/lib/note-layout';
import {orderDate} from '@/lib/commerce/order-display';
import styles from './box-note.module.css';

type Props={order:string;item:string;copy:number;number:number;kind:Template;original:string;snapshot:unknown;
 history:{revision:number;message:string;edited_at:string}[];editable:boolean};
export function BoxNote({order,item,copy,number,kind,original,snapshot,history,editable}:Props){
 const locale=useLocale(),tr=locale==='tr';
 const current=history[0]?.message??original;
 const revision=useRef(0);
 const [draft,setDraft]=useState<string|null>(null);
 const [pending,start]=useTransition();
 const [status,setStatus]=useState('');
 function save(){
  if(draft===null)return;
  setStatus('');
  start(async()=>{
   try{
    const result=await saveBoxNote(order,item,copy,revision.current,draft);
    if(result==='saved'){setDraft(null);setStatus(tr?'Not kaydedildi.':'Note saved.');return}
    if(result==='stale'){setStatus(tr?'Not başka bir oturumda değişti. Sayfayı yenileyin.':'Note changed. Refresh the page.');return}
    if(result==='closed'){setStatus(tr?'Sipariş artık düzenlenemiyor.':'This order can no longer be edited.');return}
   }catch{}
   setStatus(tr?'Not kaydedilemedi. Lütfen tekrar deneyin.':'Could not save. Try again.');
  });
 }
 return <section className={styles.card}>
  <strong>{tr?'Kutu':'Box'} {number} · {tr?'Hediye notu':'Gift note'}</strong>
  {history.length>0&&<small>{tr?(original.trim()||history.length>1?'Yönetici tarafından düzenlendi':'Yönetici tarafından eklendi'):'Updated by staff'} · {orderDate(history[0].edited_at,locale)}</small>}
  {draft===null?<>
   {current.trim()?<><p>{current}</p><NoteProof admin staffEdit={history.length>0} first={number} kind={kind} message={current} snapshot={history.length?undefined:snapshot}/></>:<p>{tr?'Hediye notu bulunmuyor.':'No gift note.'}</p>}
   {editable&&<button type="button" className="text-link" onClick={()=>{revision.current=history[0]?.revision??0;setDraft(current);setStatus('')}}>{current.trim()?(tr?'Notu düzenle':'Edit note'):(tr?'+ Hediye notu ekle':'+ Add gift note')}</button>}
  </>:<>
   <label>{tr?'Yeni hediye notu':'New gift note'} · {draft.length}/120
    <textarea rows={3} maxLength={120} value={draft} disabled={pending} onChange={e=>setDraft(e.target.value)}/>
   </label>
   {draft.trim()&&<NoteProof kind={kind} message={draft.trim()}/>}
   <div><button type="button" className="button" onClick={save} disabled={pending||!draft.trim()||draft.trim()===current.trim()}>{tr?'Notu kaydet':'Save note'}</button>
   <button type="button" className="text-link" disabled={pending} onClick={()=>{setDraft(null);setStatus('')}}>{tr?'Vazgeç':'Cancel'}</button></div>
  </>}
  {status&&<p role="status">{status}</p>}
  {history.length>0&&<details><summary>{tr?'Not geçmişi':'Note history'}</summary>
   <small>{tr?'Müşterinin ilk notu':'Original customer note'}</small><p>{original.trim()||'—'}</p>
   {history.map(h=><div key={h.revision}><small>{tr?'Yönetici':'Staff'} · {orderDate(h.edited_at,locale)}</small><p>{h.message}</p></div>)}
  </details>}
 </section>;
}
