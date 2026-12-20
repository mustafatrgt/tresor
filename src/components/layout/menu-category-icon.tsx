import type {ReactNode} from 'react';

/** Thin-line gold marks shown beside each category in the menu panel. Same stroke as the arrow icon. */
const paths: Record<string, ReactNode> = {
  'sevgiliye-ozel': <path d="M12 19.5s-7-4.3-7-9.4A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4Z"/>,
  tesekkurler: <><rect x="3.5" y="6" width="17" height="12" rx="1"/><path d="m4 6.8 8 6 8-6"/></>,
  'icimden-geldi': <><path d="M11 4c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5C8.8 9.9 10.4 8.3 11 4Z"/><path d="M18 15.5v4M16 17.5h4"/></>,
  'yeni-is-tebrik': <><rect x="3.5" y="8" width="17" height="11" rx="1.2"/><path d="M9 8V6.2C9 5.5 9.5 5 10.2 5h3.6c.7 0 1.2.5 1.2 1.2V8M3.5 13h17M11 13v1.5h2V13"/></>,
  'dogum-gunu': <><rect x="9" y="11" width="6" height="8.5" rx=".6"/><path d="M12 3.5c1.6 1.8 2 3.1 1.4 4.2a1.6 1.6 0 0 1-2.8 0c-.5-1.1 0-2.4 1.4-4.2ZM12 9v2M6 19.5h12"/></>,
  'yil-donumu': <><rect x="4" y="5.5" width="16" height="14.5" rx="1.3"/><path d="M8 3.5v3.5M16 3.5v3.5M4 9.5h16"/><path d="M12 17.6s-3.4-2-3.4-4.4a1.8 1.8 0 0 1 3.4-.9 1.8 1.8 0 0 1 3.4.9c0 2.4-3.4 4.4-3.4 4.4Z"/></>,
  'ozur-dilerim': <><path d="M7.5 5l2.2 2.2L12 4l2.3 3.2L16.5 5v4.3a4.5 4.5 0 0 1-9 0Z"/><path d="M12 13.8v6.7M12 18.5c-.4-2-2-3.2-4-3.3.3 2 1.8 3.3 4 3.3Z"/></>,
  tebrikler: <><path d="M9.5 3.5h5l-.4 5.6a2.1 2.1 0 0 1-4.2 0ZM12 11.2v8.3M9 19.5h6"/><path d="M17.5 4.5l1.2-1.2M18 7.5h1.6M6.5 4.5 5.3 3.3"/></>,
  'gecmis-olsun': <><path d="M4 17.5h16M7.5 17.5a4.5 4.5 0 0 1 9 0"/><path d="M12 8v2M6.4 10.4l1.4 1.4M17.6 10.4l-1.4 1.4M4 14.5h1.6M18.4 14.5H20M9 20.5h6"/></>,
  'cocuga-hediyeler': <><circle cx="14" cy="8" r="3.2"/><path d="m17.1 7.4 2.6.5-2.4 1.4M4 11.3c.7 1 1.5 1.4 2.6 1.4h4.8M15.9 10.6c1.9.6 3.1 1.8 3.1 3.6 0 2.8-2.4 4.8-5.6 4.8h-2.9C6.6 19 4 16.3 4 11.3M8.5 14.5c1.5 1.3 3.6 1.3 5 0"/><circle cx="14.6" cy="7.4" r=".4" fill="currentColor"/></>,
  'hos-geldin-bebek': <><circle cx="9.5" cy="9.5" r="5"/><path d="M7.5 9.5a2 2 0 0 1 2-2M13 13l4.8 4.8"/><circle cx="18.6" cy="18.6" r="1.4"/></>,
  cicekler: <><circle cx="8" cy="6.5" r="2"/><circle cx="12" cy="4.8" r="2"/><circle cx="16" cy="6.5" r="2"/><path d="m8.8 8.4 3.2 5.1M12 6.8v6.7M15.2 8.4 12 13.5M8.5 13.5h7L12 20.5Z"/></>,
  'cicek-ve-tatli': <><rect x="4.5" y="13" width="15" height="7.5" rx="1"/><path d="M3.5 13h17M12 13v7.5M12 13V9.5"/><circle cx="12" cy="6.2" r="1.4"/><path d="M12 4.8a1.6 1.6 0 1 1 1.4 2.4 1.6 1.6 0 1 1-1.4 2.4 1.6 1.6 0 1 1-1.4-2.4A1.6 1.6 0 1 1 12 4.8Z"/></>,
  'ucan-balon': <><ellipse cx="7.8" cy="7.2" rx="3.2" ry="3.8"/><ellipse cx="16.2" cy="7.2" rx="3.2" ry="3.8"/><path d="m7.2 11.6.6-.6.6.6M15.6 11.6l.6-.6.6.6M7.8 11.6c-.4 2.6 3.8 4.4 4.2 8.9M16.2 11.6c.4 2.6-3.8 4.4-4.2 8.9M6.2 6.2a1.9 1.9 0 0 1 1.2-1.3M14.6 6.2a1.9 1.9 0 0 1 1.2-1.3"/></>,
  'pelus-oyuncak': <><circle cx="12" cy="13" r="6.5"/><path d="M7.4 8.2a2.2 2.2 0 1 1-1-3.7 2.2 2.2 0 0 1 2 2.4M16.6 8.2a2.2 2.2 0 1 0 1-3.7 2.2 2.2 0 0 0-2 2.4"/><ellipse cx="12" cy="15.3" rx="2.6" ry="2"/><path d="M11.4 14.6h1.2"/><circle cx="9.6" cy="11.4" r=".35" fill="currentColor"/><circle cx="14.4" cy="11.4" r=".35" fill="currentColor"/></>,
  kurumsal: <><path d="M4 9 12 4.5 20 9ZM6.5 11v6.5M10 11v6.5M14 11v6.5M17.5 11v6.5M4.5 17.5h15M3.5 20h17"/></>,
  'mesleklere-ozel': <><circle cx="12" cy="15" r="4.5"/><path d="M9.4 11.3 7 3.5h3l2 6.2M14.6 11.3 17 3.5h-3l-1.2 3.8"/><path d="m12 13 .6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.2.7.2-1.4-1-1 1.4-.2Z"/></>,
  'buyuklerimize-ozel': <><path d="M5 10.5h11v3a5.5 5.5 0 0 1-11 0Z"/><path d="M16 11.5h1a2.3 2.3 0 0 1 0 4.6h-1.7M3.5 20.5h14M8.5 8c-.7-.9.7-1.6 0-3M12.5 8c-.7-.9.7-1.6 0-3"/></>
};

export function MenuCategoryIcon({id}: {id: string}) {
  const path = paths[id];
  if (!path) return null;
  return <svg className="menu-category-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>;
}
