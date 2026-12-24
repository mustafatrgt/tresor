'use client';

import {useState} from 'react';
import {useLocale} from 'next-intl';
import Image from 'next/image';
import {AdminIcon} from '@/components/admin/admin-nav';
import css from './stock.module.css';

type Item={k:string;name:string;sku:string;image:string|null;group:number;tracked:boolean;qty:number;threshold:number;rev:number};
type Save=(form:FormData)=>Promise<void>;
const low=(i:Item)=>i.tracked&&i.qty<=i.threshold;
const status=(i:Item)=>!i.tracked?1:!i.qty?3:low(i)?2:0;

export function StockList({items,save}:{items:Item[];save:Save}){
 const locale=useLocale(),tr=locale==='tr';
 const [group,setGroup]=useState(-1),[critical,setCritical]=useState(false);
 const [query,setQuery]=useState(''),[filter,setFilter]=useState(-1),[sort,setSort]=useState('default');
 const [edit,setEdit]=useState('');
 const groups=tr?['Ambalajlar','Ekstralar','Ana ürünler']:['Packaging','Extras','Main products'];
 const states=tr?['Stokta','Sınırsız','Kritik','Tükendi']:['In stock','Unlimited','Low','Sold out'];
 const hint=tr?'Ürün, ambalaj veya kod ara':'Search product, packaging or SKU';
 const clear=()=>{setQuery('');setFilter(-1);setCritical(false);setGroup(-1);setSort('default');};
 const shown=items.filter(i=>(group===-1||i.group===group)&&(!critical||low(i))&&(filter===-1||status(i)===filter)&&
   (i.name+' '+i.sku).toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)));
 if(sort==='name')shown.sort((a,b)=>a.name.localeCompare(b.name,locale));
 if(sort==='qty')shown.sort((a,b)=>(a.tracked?a.qty:Infinity)-(b.tracked?b.qty:Infinity));
 const heading=tr?'Durum':'Status',amount=tr?'Adet':'Quantity';
 return <>
 <div className="pl-toolbar">
  <div className={`admin-segments ${css.tabs}`} role="group" aria-label={tr?'Stok grubu':'Stock group'}>
   {[tr?'Tümü':'All',...groups].map((name,n)=><button key={name} aria-pressed={group===n-1} onClick={()=>setGroup(n-1)}>{name}<span>{n?items.filter(i=>i.group===n-1).length:items.length}</span></button>)}
  </div>
  <button className="pl-issues" aria-pressed={critical} onClick={()=>{setCritical(!critical);setFilter(-1);setGroup(-1);setQuery('');}}>
    <AdminIcon name="alert"/>{tr?'Kritik stok':'Low stock'}<span>{items.filter(low).length}</span>
  </button>
 </div>
 <div className={`pl-filters ${css.filters}`} role="search">
  <label className="pl-search"><span className="sr-only">{hint}</span><AdminIcon name="search"/><input type="search" placeholder={hint} value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label className="pl-select"><span>{heading}</span><select value={filter} onChange={e=>{setCritical(false);setFilter(Number(e.target.value));}}>
   <option value={-1}>{tr?'Tüm durumlar':'All statuses'}</option>{states.map((s,n)=><option key={s} value={n}>{s}</option>)}
  </select></label>
  <label className="pl-select"><span>{tr?'Sırala':'Sort'}</span><select value={sort} onChange={e=>setSort(e.target.value)}>
   <option value="default">{tr?'Gruba göre':'Group'}</option><option value="name">{tr?'Ad (A–Z)':'Name (A–Z)'}</option><option value="qty">{tr?'En az stok':'Lowest stock'}</option>
  </select></label>
 </div>
 <p className="pl-summary" role="status">{tr?`${items.length} kayıttan ${shown.length} tanesi gösteriliyor`:`Showing ${shown.length} of ${items.length}`}
 {(query||critical||filter!==-1||group!==-1||sort!=='default')&&<button className="text-link" onClick={clear}>{tr?'Filtreleri temizle':'Clear filters'}</button>}</p>
 {shown.length?<div className={`pl-table ${css.table}`}>
  <div className={`pl-head ${css.grid}`}><span>{tr?'Ürün / Ambalaj':'Item'}</span><span>{amount}</span><span>{heading}</span><span/></div>
  {shown.map(i=>{
   const opened=edit===i.k,action=opened?(tr?'Kapat':'Close'):(tr?'Düzenle':'Edit');
   return <div key={i.k} className={css.entry}>
    <div className={`pl-row ${css.grid}`}>
     <span className="pl-product">
      <span className="admin-thumb">{i.image?<Image src={i.image} alt="" fill sizes="52px"/>:<AdminIcon name={i.group===0?'packaging':'products'}/>}</span>
      <span className="pl-name"><strong>{i.name}</strong><small>{i.sku}</small></span>
     </span>
     <span className="admin-num">{i.tracked?`${i.qty} ${tr?'adet':'units'}`:'—'}</span>
     <span className={`admin-badge ${low(i)?css.warn:'admin-badge-active'}`}>{states[status(i)]}</span>
     <button className="button button-outline" aria-label={action+' · '+i.name} aria-expanded={opened} onClick={()=>setEdit(opened?'':i.k)}>{action}</button>
    </div>
    {opened&&<Editor key={i.rev} item={i} tr={tr} save={save}/>}
   </div>;
  })}
 </div>:<p className="admin-card admin-muted">{tr?'Bu seçimde stok kaydı yok.':'No matching inventory.'}</p>}
 </>;
}

function Editor({item:i,tr,save}:{item:Item;tr:boolean;save:Save}){
 const [mode,setMode]=useState(i.tracked?'count':'unlimited');
 const modes=tr?['Sayım','Giriş','Çıkış','Sınırsız']:['Count','Receipt','Removal','Unlimited'];
 return <form action={save} className={css.editor}>
  <input type="hidden" name="item" value={i.k}/><input type="hidden" name="revision" value={i.rev}/>
  <label className="pl-select"><span>{tr?'İşlem':'Action'}</span><select name="mode" value={mode} onChange={e=>setMode(e.target.value)}>
   {['count','add','remove','unlimited'].map((v,n)=><option key={v} value={v}>{modes[n]}</option>)}
  </select></label>
  <label className="pl-select"><span>{tr?'Adet':'Quantity'}</span><input key={mode} name="amount" type="number" min="0" max="1000000" required readOnly={mode==='unlimited'} defaultValue={mode==='add'||mode==='remove'?'':i.qty}/></label>
  <label className="pl-select"><span>{tr?'Uyarı eşiği':'Low stock at'}</span><input name="warning" type="number" min="0" max="1000000" required defaultValue={i.threshold}/></label>
  <button className="button">{tr?'Kaydet':'Save'}</button>
  <small className="admin-muted">{tr?'Sayım toplam adedi belirler. Giriş ekler, çıkış düşer. Sınırsız modda adet değişmez.':'Count sets the total. Receipt adds, removal subtracts. Unlimited keeps the balance.'}</small>
 </form>;
}
