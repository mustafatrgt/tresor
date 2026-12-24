'use client';
import {useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import type {CompositionOptions} from '@/lib/commerce/composition';
import {AdminIcon} from './admin-nav';
import styles from './composition.module.css';

export function CompositionFields({options,kind}:{options:CompositionOptions;kind:string}){
 const locale=useLocale(),t=useTranslations('Composition');
 const saved=options.filter(o=>o.units!==null);
 const [combo,setCombo]=useState(saved.length>0);
 const [lines,setLines]=useState(()=>saved.length?saved.map(o=>({id:o.pid,qty:String(o.units)})):[{id:'',qty:'1'},{id:'',qty:'1'}]);
 const change=(index:number,patch:{id?:string;qty?:string})=>setLines(old=>old.map((line,i)=>i===index?{...line,...patch}:line));
 const name=(o:CompositionOptions[number])=>(locale==='en'?o.en:o.tr)||o.tr||o.sku;
 const blocked=kind==='addon'||options.length<2;
 if(kind==='addon'&&!combo)return <input type="hidden" name="structure" value="single"/>;
 return <section className={`admin-card product-editor-card ${styles.card}`} aria-labelledby="composition-title">
  <header className="admin-card-head pe-head">
   <div className="pe-head-title"><span className="pe-icon"><AdminIcon name="sets"/></span>
   <div><h2 id="composition-title">{t('title')}</h2><p className="admin-muted">{t('hint')}</p></div></div>
  </header>
  <input type="hidden" name="structure" value={combo?'combo':'single'}/>
  <div role="group" aria-labelledby="composition-title" className={`admin-segments ${styles.tabs}`}>
   <button type="button" aria-pressed={!combo} onClick={()=>setCombo(false)}>{t('single')}</button>
   <button type="button" aria-pressed={combo} disabled={blocked} onClick={()=>setCombo(true)}>{t('combo')}</button>
  </div>
  {blocked&&<p className="admin-muted">{kind==='addon'?t('addon'):t('minimum')}</p>}
  {!combo&&saved.length>0&&<p role="status" className="notice">{t('disconnect')}</p>}
  {combo&&<>
   {lines.map((line,i)=><div key={i} className={styles.line}>
    <label className="admin-field"><span>{t('item')} {i+1}</span>
     <select required name="component" value={line.id} onChange={e=>change(i,{id:e.target.value})}>
      <option value="">{t('pick')}</option>
      {options.map(o=><option key={o.pid} value={o.pid} disabled={o.pid!==line.id&&lines.some(l=>l.id===o.pid)}>
       {name(o)} · {o.sku}{!o.available?' · '+t('inactive'):''}
      </option>)}
     </select>
    </label>
    <label className="admin-field"><span>{t('quantity')}</span>
     <input name="units" value={line.qty} type="number" inputMode="numeric" required min="1" max="99" onChange={e=>change(i,{qty:e.target.value})}/>
    </label>
    {lines.length>2&&<button className="admin-icon-button" type="button" aria-label={t('remove')+' '+(i+1)} onClick={()=>setLines(lines.filter((_,j)=>i!==j))}><AdminIcon name="trash"/></button>}
   </div>)}
   {lines.length<Math.min(50,options.length)&&<button className="button button-outline" type="button" onClick={()=>setLines([...lines,{id:'',qty:'1'}])}><AdminIcon name="newProduct"/>{t('add')}</button>}
   {lines.some(l=>options.some(o=>o.pid===l.id&&!o.available))&&<p role="status" className="notice">{t('warning')}</p>}
   <small className="admin-muted">{t('packaging')}</small>
  </>}
 </section>;
}
