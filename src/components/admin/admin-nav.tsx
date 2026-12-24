'use client';
import {useLayoutEffect, useRef, useState} from 'react';
import type {Permission} from '@/lib/admin/permissions';
import {allowedNav} from '@/lib/admin/nav';
import {useTranslations} from 'next-intl';
import {Link, usePathname} from '@/i18n/panel-navigation';

const paths = {
  overview: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  analytics: 'M4 19V11M9.5 19V5M15 19v-6M20.5 19V8M3 21h19',
  orders: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  customers: 'M15.5 19v-1a3.5 3.5 0 0 0-3.5-3.5H7A3.5 3.5 0 0 0 3.5 18v1M9.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20.5 19v-1a3.5 3.5 0 0 0-2.6-3.4M15.5 5.1a3 3 0 0 1 0 5.8',
  coupons: 'M3.5 7.5h17v3a1.8 1.8 0 0 0 0 3v3h-17v-3a1.8 1.8 0 0 0 0-3zM14 7.5v9',
  products: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  stock: 'M3 4h18v4H3zM5 8v12h14V8M9 12h6',
  sets: 'M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5C10 4 7 4 7 6s3 1.5 5 1.5c2 0 5 .5 5-1.5s-3-2-5 1.5',
  crossSells: 'M10 14a4 4 0 0 1 0-6l2-2a4 4 0 0 1 6 6l-1 1M14 10a4 4 0 0 1 0 6l-2 2a4 4 0 0 1-6-6l1-1',
  reviews: 'M4 19.5l1.4-3.9A7.5 7.5 0 1 1 8.6 18.4zM12 7.8l1.15 2.3 2.5.37-1.82 1.77.43 2.5L12 13.55l-2.26 1.19.43-2.5-1.82-1.77 2.5-.37z',
  newProduct: 'M12 5v14M5 12h14',
  packaging: 'M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5zM3.5 8.5 12 13l8.5-4.5M12 13v7M7.75 6.25l8.5 4.5',
  delivery: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01',
  team: 'M12 3l7 3v5c0 4.6-3 8.1-7 10-4-1.9-7-5.4-7-10V6zM9.3 12.2l2 2 3.6-4.2',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  payments: 'M3 6h18v12H3zM3 10h18M7 15h4'
} as const;
export type AdminIconName = keyof typeof paths | keyof typeof extra;
const extra = {
  user: 'M19 20v-1a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', mail: 'M3 6h18v12H3zM3 7l9 6.5L21 7', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5', chat: 'M4 20l1.5-4.2A8 8 0 1 1 8.4 18.8z',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5M9 9h6M9 12.5h3', flag: 'M5 21V4M5 4h12l-2.5 4L17 12H5',
  store: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.01', photo: 'M4 6h16v12H4zM8 14l3-3 5 5M15 10h.01', check: 'M5 12.5l4.5 4.5L19 7.5',
  arrow: 'M5 12h14M13 6l6 6-6 6', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', copy: 'M8 8h12v12H8zM4 16V4h12',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', chevron: 'M6 9l6 6 6-6', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4.2-4.2',
  rail: 'M4 5h16v14H4zM9.5 5v14', enter: 'M19 6v6a2 2 0 0 1-2 2H6M9.5 10.5L6 14l3.5 3.5',
  drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', chevronLeft: 'M15 6l-6 6 6 6', chevronRight: 'M9 6l6 6-6 6',
  ruler: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2', wheat: 'M12 21V9M12 13c-3 0-5-2-5-5 3 0 5 2 5 5zM12 13c3 0 5-2 5-5-3 0-5 2-5 5zM12 8c-2 0-3-2-3-4 2 0 3 2 3 4zM12 8c2 0 3-2 3-4-2 0-3 2-3 4z',
  close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  text: 'M4 6h16M4 11h16M4 16h10', tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01', eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  folder: 'M3 6h6l2 2h10v11H3z', archive: 'M3 5h18v4H3zM5 9v10h14V9M10 13h4', refresh: 'M20 11a8 8 0 0 0-14.9-4M4 4v4h4M4 13a8 8 0 0 0 14.9 4M20 20v-4h-4', bank: 'M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M12 3l9 5H3z', door: 'M6 20V4h12v16M3 20h18M14 12h.01', percent: 'M19 5L5 19M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4', star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z'
} as const;

export function AdminIcon({name}: {name: AdminIconName}) {
  const d = name in paths ? paths[name as keyof typeof paths] : extra[name as keyof typeof extra];
  // data-icon lets the menu give each icon its own small motion; pathLength lets it redraw the stroke.
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-icon={name}><path d={d} pathLength={1}/></svg>;
}

/**
 * Yönetim panelinin yan menüsü; yalnızca kişinin yetkisi olan bölümleri gösterir.
 * Seçili sayfanın zemini tek bir parça olarak sayfadan sayfaya kayar (geniş ekranda dikey, dar ekranda yatay).
 */
export function AdminNav({permissions, owner, admin}: {permissions: Permission[]; owner: boolean; admin: boolean}) {
  const t = useTranslations('AdminShell'), pathname = usePathname();
  const nav = useRef<HTMLElement>(null), [mark, setMark] = useState<{x: number; y: number; w: number; h: number} | null>(null);
  const current = (href: string) => href === '/panel' ? pathname === href : pathname === href || pathname.startsWith(href + '/');
  useLayoutEffect(() => {
    const place = () => {
      const link = nav.current?.querySelector<HTMLElement>('a[aria-current="page"]');
      setMark(link ? {x: link.offsetLeft, y: link.offsetTop, w: link.offsetWidth, h: link.offsetHeight} : null);
    };
    place();
    nav.current?.querySelector<HTMLElement>('a[aria-current="page"]')?.scrollIntoView({block: 'nearest', inline: 'nearest'});
    // The menu narrows to an icon rail and widens again; the mark follows its link through both.
    const watch = new ResizeObserver(place);
    if (nav.current) watch.observe(nav.current);
    return () => watch.disconnect();
  }, [pathname]);
  return <nav ref={nav} className="admin-nav" aria-label={t('navLabel')} data-ready={mark ? '' : undefined}>
    <span className="admin-nav-mark" aria-hidden="true" style={mark ? {transform: `translate(${mark.x}px, ${mark.y}px)`, width: mark.w, height: mark.h} : {opacity: 0}}/>
    {allowedNav(permissions, owner, admin).map(group => <div key={group.key}>
      <h2>{t(group.key)}</h2>
      <ul>{group.items.map(item => <li key={item.key}><Link href={item.href} aria-current={current(item.href) ? 'page' : undefined} data-tip={t(item.key)}><AdminIcon name={item.key}/><span>{t(item.key)}</span></Link></li>)}</ul>
    </div>)}
  </nav>;
}

/** Narrows the side menu to icons and back. The choice is kept in a cookie so the next page arrives already in that shape. */
export function RailToggle({narrow: initial}: {narrow: boolean}) {
  const t = useTranslations('AdminShell');
  const [narrow, setNarrow] = useState(initial);
  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const app = event.currentTarget.closest('.admin-app');
    if (!app) return;
    const next = app.toggleAttribute('data-rail');
    document.cookie = `tresor-rail=${next ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
    setNarrow(next);
  };
  const label = t(narrow ? 'railExpand' : 'railCollapse');
  return <button type="button" className="admin-rail-toggle" onClick={toggle} aria-label={label} title={label}><AdminIcon name="rail"/></button>;
}
