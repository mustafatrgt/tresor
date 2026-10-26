import type {SVGProps} from 'react';
export function Icon({name, ...props}: SVGProps<SVGSVGElement> & {name: 'bag' | 'search' | 'menu' | 'close' | 'arrow' | 'gift' | 'flower' | 'spark'}) {
  const paths = {bag: <><path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></>, search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>, menu: <><path d="M3 7h18M3 12h18M3 17h18"/></>, close: <path d="m5 5 14 14M19 5 5 19"/>, arrow: <path d="M3 12h17m-6-6 6 6-6 6"/>, gift: <><path d="M4 10h16v11H4zM3 6h18v4H3zM12 6v15"/><path d="M12 6C4 6 7 0 10 3l2 3Zm0 0c8 0 5-6 2-3l-2 3Z"/></>, flower: <><path d="M12 21v-9m0 6c-6 0-7-5-7-5 5 0 7 5 7 5Zm0 2c6 0 7-5 7-5-5 0-7 5-7 5Z"/><path d="M12 12C2 12 4 5 8 6c0-7 8-7 8 0 4-1 6 6-4 6Z"/></>, spark: <path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z"/>};
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
export function Divider() { return <div className="ornament" aria-hidden="true"><span/>✦<span/></div>; }
