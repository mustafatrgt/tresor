'use client';
import {useEffect,useId,useRef,useState} from 'react';
type Option={value:string;label:string};
export function OrderFilterSelect({name,label,defaultValue,options}:{name:string;label:string;defaultValue:string;options:Option[]}) {
 const id=useId();
 const [value,onChange]=useState(defaultValue);
 const selected=options.find(option=>option.value===value)??options[0];
 const [open,setOpen]=useState(false);
 const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),buttons=useRef<(HTMLButtonElement|null)[]>([]);
 useEffect(()=>{
  if(!open) return;
  buttons.current[options.findIndex(option=>option.value===value)]?.focus();
  function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node)) setOpen(false);}
  document.addEventListener('pointerdown',outside);
  return ()=>document.removeEventListener('pointerdown',outside);
 },[open,value,options]);
 function close(){setOpen(false);trigger.current?.focus();}
 return <div className="sort-field order-filter-select" ref={root} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget)) setOpen(false);}}>
  <input type="hidden" name={name} value={value}/><span id={`${id}-label`}>{label}</span>
  <div className="sort-select-wrap">
   <button ref={trigger} type="button" className="sort-trigger" aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="menu" aria-expanded={open} aria-controls={`${id}-options`} onPointerDown={event=>{if(open&&event.button===0)event.preventDefault();}} onClick={()=>setOpen(current=>!current)} onKeyDown={event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setOpen(true);}}}>
    <svg className="sort-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6"/></svg><span id={`${id}-value`}>{selected.label}</span><svg className="sort-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>
   </button>
   <div id={`${id}-options`} role="menu" aria-labelledby={`${id}-label`} className="sort-options" data-open={open} inert={!open} aria-hidden={!open}>
    {options.map((option,index)=><button ref={element=>{buttons.current[index]=element;}} type="button" role="menuitemradio" aria-checked={value===option.value} tabIndex={open?0:-1} key={option.value} onClick={()=>{onChange(option.value);close();}} onKeyDown={event=>{
     if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
     else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){
      event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;buttons.current[next]?.focus();
     }
    }}><span>{option.label}</span><span className="sort-check" aria-hidden="true">{value===option.value?'✓':''}</span></button>)}
   </div>
  </div>
 </div>;
}
