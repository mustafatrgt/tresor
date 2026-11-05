'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {useTranslations} from 'next-intl';
const options=['featured','priceAsc','priceDesc'] as const;
export type SortOrder=typeof options[number];
export function SortControl({value,onChange}:{value:SortOrder;onChange:(value:SortOrder)=>void}) {
 const t=useTranslations('Shop'),id=useId();
 const [open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),buttons=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{
  if(!open) return;
  buttons.current[options.indexOf(value)]?.focus();
  function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node)) setOpen(false);}
  document.addEventListener('pointerdown',outside);
  return ()=>document.removeEventListener('pointerdown',outside);
 },[open,value]);
 function close(){setOpen(false);trigger.current?.focus();}
 return <div className="sort-field" ref={root} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)) setOpen(false);}}>
  <span id={`${id}-label`}>{t('sort')}</span>
  <div className="sort-select-wrap">
   <button ref={trigger} type="button" className="sort-trigger" aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="menu" aria-expanded={open} aria-controls={`${id}-options`} onPointerDown={event=>{if(open&&event.button===0)event.preventDefault();}} onClick={()=>setOpen(current=>!current)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);}}}>
    <svg className="sort-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6"/></svg><span id={`${id}-value`}>{t(value)}</span><svg className="sort-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>
   </button>
   <div id={`${id}-options`} role="menu" aria-labelledby={`${id}-label`} className="sort-options" data-open={open} inert={!open} aria-hidden={!open}>
    {options.map((option,index)=><button ref={element=>{buttons.current[index]=element;}} type="button" role="menuitemradio" aria-checked={value===option} tabIndex={open?0:-1} key={option} onClick={()=>{onChange(option);close();}} onKeyDown={event=>{
     if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
     else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;buttons.current[next]?.focus();
     }
    }}><span>{t(option)}</span><span className="sort-check" aria-hidden="true">{value===option?'✓':''}</span></button>)}
   </div>
  </div>
 </div>;
}
