'use client';
import {useEffect,useState} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

export function BackToTop(){
 const t=useTranslations('Nav');
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  const update=()=>setVisible(window.scrollY>900);
  update();window.addEventListener('scroll',update,{passive:true});
  return()=>window.removeEventListener('scroll',update);
 },[]);
 return <button type="button" className="back-to-top" data-visible={visible} tabIndex={visible?0:-1} aria-hidden={!visible} aria-label={t('backToTop')} onClick={()=>{
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  // The button hides at the top, so release focus; the next Tab starts from the page top.
  (document.activeElement as HTMLElement|null)?.blur();
 }}><Icon name="up"/></button>;
}
