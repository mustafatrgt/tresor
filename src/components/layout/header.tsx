'use client';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {useEffect, useRef, useState, type ComponentProps} from 'react';
import {useParams} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {Link, usePathname} from '@/i18n/navigation';
import {MenuCategoryIcon} from './menu-category-icon';
import {menuCategories,menuSpecialDayIds,specialDayCategories} from '@/lib/menu-categories';
import {categoryHref, collectionPageHref, findCollectionPage} from '@/lib/collection-pages';
import {Divider, Icon} from '@/components/ui';
import {PromoTicker} from './promo-ticker';
import {SpecialDayReminder} from './special-day-reminder';
import {SearchBox} from './search-box';
import {useCart} from '@/components/shop/cart-provider';
import {useFavorites} from '@/components/shop/favorites-provider';
import {fullBagPages} from '@/components/shop/cart-drawer';
/** Ways to reach the shop, from the store settings; empty fields are left out of the menu. */
export type HeaderContact = {phone: string; email: string; whatsapp: string | null};
export function Header({deadline, contact}: {deadline: string | null; contact: HeaderContact}) {
  const t = useTranslations('Nav'); const c = useTranslations('CategoryMenu'); const locale = useLocale(); const pathname = usePathname(); const params = useParams();
  // This page in the other language. Product and legal pages then forward to their own address in that language.
  // In maintenance a shop address is shown the maintenance page, so the route's own params (a product's slug) are
  // missing; the language switch then points at the home page instead of failing to build the address.
  const complete = [...pathname.matchAll(/\[(?:\.\.\.)?(\w+)\]/g)].every(([, key]) => params[key] !== undefined);
  const category = typeof params.kategori === 'string'
    ? findCollectionPage('collection', params.kategori, locale)
    : typeof params.gun === 'string'
      ? findCollectionPage('occasion', params.gun, locale)
      : undefined;
  const languageHref = (code: string) => category ? collectionPageHref(category, code) : (complete ? {pathname, params} : '/') as unknown as ComponentProps<typeof Link>['href'];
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
  }, [open]);
  const close = () => setOpen(false);
  const {items, openDrawer} = useCart(); const favorites = useFavorites(); const count = items.reduce((n, i) => n + i.quantity, 0);
  // Outside the bag and checkout pages the bag icon opens the side panel; modified clicks still open /sepet.
  const openBag = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (fullBagPages.has(pathname) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault(); setOpen(false); openDrawer();
  };
  // Yönetim panelinin kendi yan menüsü ve üst bilgisi vardır; mağaza başlığı orada gösterilmez.
  if (pathname === '/panel' || pathname.startsWith('/panel/')) return null;
  return <><a href="#main" className="skip-link">{t('skip')}</a><div className="sticky-header"><header className="site-header"><div className="header-inner"><div className="header-start" ref={menuRef}><button ref={triggerRef} className="icon-button menu-trigger" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="account-navigation" aria-label={open ? t('close') : t('menu')}><Icon name={open ? 'close' : 'menu'}/></button><div className="menu-backdrop" data-open={open} aria-hidden="true" onClick={close}/><div id="account-navigation" className="menu-panel" data-open={open} aria-hidden={!open} inert={!open}>
<div className="menu-panel-head"><button type="button" className="icon-button menu-panel-close" onClick={() => {close(); triggerRef.current?.focus();}} aria-label={t('close')}><Icon name="close"/></button><Link href="/" className="menu-panel-logo" onClick={close} aria-label={`Trésor — ${t('home')}`}><Image src="/images/logo.svg" alt="" width={700} height={215}/></Link><Divider/><h2 className="sr-only">{t('menu')}</h2></div>
<nav className="menu-panel-account" aria-label={t('accountMenu')}><Link href="/hesabim" onClick={close}>{t('membership')}</Link><Link href="/favorilerim" onClick={close}>{t('favorites')}{favorites.ready && favorites.ids.length > 0 && <span className="menu-count">{favorites.ids.length}</span>}</Link><Link href="/siparis-takibi" onClick={close}>{t('tracking')}</Link></nav>
<h2 className="menu-panel-label" id="menu-categories-title">{t('categoriesTitle')}</h2>
<nav className="menu-panel-categories" aria-labelledby="menu-categories-title">{menuCategories.filter(category => category.id !== 'iletisim' && (menuSpecialDayIds.includes(category.id) || !specialDayCategories.some(day => day.id === category.id))).map(category => <Link key={category.id} href={categoryHref(category.id, locale)} onClick={close}><span className="menu-category-name"><MenuCategoryIcon id={category.id}/>{c(category.key)}</span><Icon name="arrow"/></Link>)}</nav>
<section className="menu-panel-feature" aria-labelledby="menu-feature-title"><div className="menu-panel-arch"><Image src="/images/hero/votre-palais-kaide.webp" alt={t('featuredAlt')} width={1400} height={910} sizes="240px"/></div><div className="menu-panel-feature-copy"><span>{t('featured')}</span><h2 id="menu-feature-title">{t('featuredTitle')}</h2><p>{t('featuredText')}</p><Link href="/koleksiyonlar" className="menu-panel-cta" onClick={close}>{t('discover')}<Icon name="arrow"/></Link></div></section>
<div className="menu-panel-foot"><p className="menu-panel-note"><Icon name="courier"/>{deadline ? t('tickerSameDay', {time: deadline}) : t('tickerCourier')}</p><nav className="menu-panel-language" aria-label={t('languageTitle')}>{routing.locales.map(code => <Link key={code} href={languageHref(code)} locale={code} lang={code} hrefLang={code} aria-current={code === locale ? 'true' : undefined} onClick={close}>{t(`languages.${code}`)}</Link>)}</nav><address className="menu-panel-contact"><Link href={{pathname: '/yardim', hash: 'iletisim'}} onClick={close}><Icon name="mail"/>{c('contact')}</Link>{contact.phone && <a href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}>{contact.phone}</a>}{contact.whatsapp && <a href={contact.whatsapp} rel="noopener" target="_blank"><Icon name="whatsapp"/>WhatsApp</a>}{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}</address></div>
</div></div><Link href="/" className="brand" aria-label={`Trésor — ${t('home')}`} onClick={() => setOpen(false)}><span className="brand-mark"><Image src="/images/logo.svg" alt="Trésor — L’art d’offrir" width={700} height={215} className="brand-image" priority/></span></Link><div className="header-actions"><Link className="language" href={languageHref(locale === 'tr' ? 'en' : 'tr')} locale={locale === 'tr' ? 'en' : 'tr'} aria-label={t('language')}>{locale.toUpperCase()} <span>/ {locale === 'tr' ? 'EN' : 'TR'}</span></Link><SearchBox onOpen={()=>setOpen(false)}/><Link href="/sepet" className="bag-link" onClick={openBag} aria-haspopup={fullBagPages.has(pathname) ? undefined : 'dialog'} aria-label={`${t('cart')} (${count})`}><Icon name="bag"/><span className="bag-word">{t('cart')}</span><span className="bag-count">{count}</span></Link></div></div></header></div><SpecialDayReminder deadline={deadline}/><PromoTicker deadline={deadline}/></>;
}
