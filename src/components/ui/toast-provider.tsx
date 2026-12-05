'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';

/** What a notification's button does: open the bag panel, or go to a page. */
export type ToastAction={kind:'bag'}|{kind:'link';href:'/favorilerim'};
export type Toast={id:number;key:string;title:string;detail?:string;action?:ToastAction;count:number;at:number};
type Notice=Pick<Toast,'key'|'title'|'detail'|'action'>;

const Context=createContext<{toasts:Toast[];notify:(notice:Notice)=>void;dismiss:(id:number)=>void}|null>(null);

// A notice with the same key replaces the previous one, so repeated clicks never pile up.
// Several adds within a moment (e.g. a whole personalised box) are merged into one notice with a count.
const mergeWindow=400,maxVisible=3;

export function ToastProvider({children}:{children:React.ReactNode}){
 const [toasts,setToasts]=useState<Toast[]>([]);
 const nextId=useRef(0);
 const dismiss=useCallback((id:number)=>setToasts(old=>old.filter(toast=>toast.id!==id)),[]);
 const notify=useCallback((notice:Notice)=>{
  const now=Date.now();nextId.current+=1;const id=nextId.current;
  setToasts(old=>{
   const previous=old.find(toast=>toast.key===notice.key);
   const count=previous&&now-previous.at<mergeWindow?previous.count+1:1;
   return [...old.filter(toast=>toast.key!==notice.key),{...notice,id,count,at:now}].slice(-maxVisible);
  });
 },[]);
 return <Context.Provider value={{toasts,notify,dismiss}}>{children}</Context.Provider>;
}
export function useToast(){const context=useContext(Context);if(!context)throw new Error('ToastProvider is required');return context;}

/** Hides a notice after a few seconds, but never while the pointer or keyboard focus is on it. */
export function useAutoDismiss(id:number,dismiss:(id:number)=>void,paused:boolean,duration=4500){
 useEffect(()=>{
  if(paused)return;
  const timer=window.setTimeout(()=>dismiss(id),duration);
  return()=>window.clearTimeout(timer);
 },[id,dismiss,paused,duration]);
}
