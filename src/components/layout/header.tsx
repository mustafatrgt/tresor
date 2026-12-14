'use client';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {useEffect, useRef, useState, type ComponentProps} from 'react';
import {useParams} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {Link, usePathname} from '@/i18n/navigation';
import {menuCategories,specialDayCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
import {PromoTicker} from './promo-ticker';
import {SearchBox} from './search-box';
import {useCart} from '@/components/shop/cart-provider';
import {useFavorites} from '@/components/shop/favorites-provider';
import {fullBagPages} from '@/components/shop/cart-drawer';
import {boxBuilderEnabled} from '@/lib/features';
export function Header({deadline}: {deadline: string | null}) {
  const days = useTranslations('SpecialDays'); const t = useTranslations('Nav'); const c = useTranslations('CategoryMenu'); const locale = useLocale(); const pathname = usePathname(); const params = useParams();
  // This page in the other language. Product and legal pages then forward to their own address in that language.
  const here = {pathname, params} as unknown as ComponentProps<typeof Link>['href'];
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) { if (!menuRef.current?.contains(event.target as Node)) setOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') {setOpen(false); triggerRef.current?.focus();} }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape);};
  }, [open]); const {items, openDrawer} = useCart(); const favorites = useFavorites(); const count = items.reduce((n, i) => n + i.quantity, 0);
  // Outside the bag and checkout pages the bag icon opens the side panel; modified clicks still open /sepet.
  const openBag = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (fullBagPages.has(pathname) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault(); setOpen(false); openDrawer();
  };
  // Yönetim panelinin kendi yan menüsü ve üst bilgisi vardır; mağaza başlığı orada gösterilmez.
  if (pathname === '/panel' || pathname.startsWith('/panel/')) return null;
  return <><a href="#main" className="skip-link">{t('skip')}</a><div className="sticky-header"><header className="site-header"><div className="header-inner"><div className="header-start" ref={menuRef}><button ref={triggerRef} className="icon-button menu-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="account-navigation" aria-label={open ? t('close') : t('menu')}><Icon name={open ? 'close' : 'menu'}/></button><div id="account-navigation" className="account-navigation" data-open={open} aria-hidden={!open} inert={!open}><h2 className="account-navigation-title">{t('menu')}</h2><nav aria-label={t('accountMenu')}>{<Link href="/hesabim" onClick={() => setOpen(false)}>{t('membership')}<Icon name="arrow"/></Link>}<Link href="/favorilerim" onClick={() => setOpen(false)}>{t('favorites')}{favorites.ready && favorites.ids.length > 0 ? <span className="menu-count">{favorites.ids.length}</span> : <Icon name="arrow"/>}</Link><Link href="/siparis-takibi" onClick={()=>setOpen(false)}>{t('tracking')}<Icon name="arrow"/></Link></nav><div className="menu-language"><h2 id="menu-language-title">{t('languageTitle')}</h2><nav className="category-menu-links" aria-labelledby="menu-language-title">{routing.locales.map(code=><Link key={code} href={here} locale={code} lang={code} hrefLang={code} aria-current={code===locale?'true':undefined} onClick={()=>setOpen(false)}>{t(`languages.${code}`)}{code===locale?<Icon name="check"/>:<Icon name="arrow"/>}</Link>)}</nav></div><h2>{t('categoriesTitle')}</h2><nav className="category-menu-links" aria-label={t("categoriesTitle")}>{menuCategories.filter(category=>!specialDayCategories.some(day=>day.id===category.id)).map(category => <Link key={category.id} href={category.href ?? {pathname: '/koleksiyonlar', query: {category: category.id}}} onClick={() => setOpen(false)}>{c(category.key)}<Icon name="arrow"/></Link>)}</nav><h2>{t('occasions')}</h2><nav className="category-menu-links" aria-label={t('occasions')}><Link href="/ozel-gunler" onClick={()=>setOpen(false)}>{days('explore')}<Icon name="arrow"/></Link>{specialDayCategories.map(category=><Link key={category.id} href={{pathname: '/koleksiyonlar', query: {category: category.id}}} onClick={()=>setOpen(false)}>{c(category.key)}<Icon name="arrow"/></Link>)}</nav></div></div><Link href="/" className="brand" aria-label={`Trésor — ${t('home')}`} onClick={() => setOpen(false)}><span className="brand-mark"><Image src="/images/logo.webp" alt="Trésor — L’art d’offrir" width={852} height={371} sizes="(max-width: 899px) 156px, 215px" className="brand-image" priority/></span></Link><div className="header-actions"><Link className="language" href={here} locale={locale === 'tr' ? 'en' : 'tr'} aria-label={t('language')}>{locale.toUpperCase()} <span>/ {locale === 'tr' ? 'EN' : 'TR'}</span></Link><SearchBox onOpen={()=>setOpen(false)}/><Link href="/sepet" className="bag-link" onClick={openBag} aria-haspopup={fullBagPages.has(pathname) ? undefined : 'dialog'} aria-label={`${t('cart')} (${count})`}><Icon name="bag"/><span className="bag-word">{t('cart')}</span><span className="bag-count">{count}</span></Link></div></div></header></div><nav className="subnav" aria-label={t('menu')}><Link href="/koleksiyonlar">{t('collections')}</Link>{boxBuilderEnabled && <Link href="/kutunu-tasarla">{t('boxes')}</Link>}<Link href="/hikayemiz">{t('about')}</Link></nav><PromoTicker deadline={deadline}/></>;
}
