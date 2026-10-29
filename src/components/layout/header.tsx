'use client';
import Image from 'next/image';
import {useLocale, useTranslations} from 'next-intl';
import {useEffect, useRef, useState} from 'react';
import {Link, usePathname} from '@/i18n/navigation';
import {menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
import {PromoTicker} from './promo-ticker';
import {useCart} from '@/components/shop/cart-provider';
export function Header() {
  const t = useTranslations('Nav'); const c = useTranslations('CategoryMenu'); const locale = useLocale(); const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) { if (!menuRef.current?.contains(event.target as Node)) setOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') {setOpen(false); triggerRef.current?.focus();} }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape);};
  }, [open]); const {items} = useCart(); const count = items.reduce((n, i) => n + i.quantity, 0);
  return <><a href="#main" className="skip-link">{t('skip')}</a><div className="announcement">{t('announcement')} <span aria-hidden="true">✦</span> <Link href="/kutunu-tasarla">{t('boxes')}</Link></div><div className="sticky-header"><header className="site-header"><div className="header-inner"><div className="header-start" ref={menuRef}><button ref={triggerRef} className="icon-button menu-trigger" onClick={() => {setOpen(!open); setSelected(null);}} aria-expanded={open} aria-controls="account-navigation" aria-label={open ? t('close') : t('menu')}><Icon name={open ? 'close' : 'menu'}/></button><nav className="desktop-nav" aria-label={t('collections')}><Link href="/koleksiyonlar?category=douceurs">Douceurs</Link><Link href="/koleksiyonlar?category=fleurs">Fleurs</Link><Link href="/koleksiyonlar?category=cadeaux">Cadeaux</Link></nav>{open && <div id="account-navigation" className="account-navigation"><nav aria-label={t('accountMenu')}>{<Link href="/hesabim" onClick={() => setOpen(false)}>{t('membership')}<Icon name="arrow"/></Link>}{['favorites', 'tracking'].map(key => <button key={key} onClick={() => setSelected(selected === key ? null : key)} aria-expanded={selected === key} aria-controls="account-menu-message">{t(key)}<Icon name="arrow"/></button>)}</nav><div id="account-menu-message" role="status">{selected && <p className="account-menu-message">{t(`${selected}Notice`)}</p>}</div><h2>{t('categoriesTitle')}</h2><nav className="category-menu-links" aria-label={t("categoriesTitle")}>{menuCategories.map(category => <Link key={category.id} href={category.href ?? `/koleksiyonlar?category=${category.id}`} onClick={() => setOpen(false)}>{c(category.key)}<Icon name="arrow"/></Link>)}</nav></div>}</div><Link href="/" className="brand" aria-label={`Trésor — ${t('home')}`} onClick={() => setOpen(false)}><Image src="/images/logo.webp" alt="Trésor — L’art d’offrir" width={210} height={91} sizes="(max-width: 899px) 128px, 144px" className="brand-image" priority/></Link><div className="header-actions"><Link className="language" href={pathname} locale={locale === 'tr' ? 'en' : 'tr'} aria-label={t('language')}>{locale.toUpperCase()} <span>/ {locale === 'tr' ? 'EN' : 'TR'}</span></Link><Link href="/koleksiyonlar#search" className="icon-button search-link" aria-label={t('search')}><Icon name="search"/></Link><Link href="/sepet" className="bag-link" aria-label={`${t('cart')} (${count})`}><Icon name="bag"/><span className="bag-word">{t('cart')}</span><span className="bag-count">{count}</span></Link></div></div></header></div><nav className="subnav" aria-label={t('menu')}><Link href="/koleksiyonlar">{t('collections')}</Link><Link href="/kutunu-tasarla">{t('boxes')}</Link><Link href="/#ozel-gunler">{t('occasions')}</Link><Link href="/hikayemiz">{t('about')}</Link></nav><PromoTicker/></>;
}
