'use client';
import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';

export function CategoryStrip({category, occasion}: {category: string; occasion: string}) {
  const t = useTranslations('Shop');
  const c = useTranslations('CategoryMenu');
  const o = useTranslations('Occasions');
  const n = useTranslations('Nav');
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({start: true, end: false});
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    function update() {
      if (!element) return;
      setEdges({start: element.scrollLeft <= 1, end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 1});
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener('scroll', update, {passive: true});
    // Keep a selected category visible after navigating directly to it.
    const selected = element.querySelector<HTMLElement>('[aria-current="page"]');
    if (selected) {
      const item = selected.getBoundingClientRect();
      const viewport = element.getBoundingClientRect();
      if (item.left < viewport.left || item.right > viewport.right) element.scrollLeft += item.left - viewport.left;
    }
    return () => {observer.disconnect(); element.removeEventListener('scroll', update);};
  }, [category, occasion]);
  function scroll(direction: number) {
    const element = strip.current;
    element?.scrollBy({left: direction * element.clientWidth * .75, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  const mappedOccasions: Record<string, string> = {'sevgiliye-ozel': 'valentines', 'dogum-gunu': 'birthday', 'yil-donumu': 'anniversary'};
  return <div className="category-strip"><button className="strip-arrow strip-arrow-previous" onClick={() => scroll(-1)} disabled={edges.start} aria-label={t('previousCategories')} aria-controls="catalog-categories"><Icon name="arrow"/></button><div id="catalog-categories" className="filters" ref={strip} role="navigation" aria-label={n('categoriesTitle')}><Link href="/koleksiyonlar" className={!category && !occasion ? 'active' : ''} aria-current={!category && !occasion ? 'page' : undefined}>{t('all')}</Link>{menuCategories.filter(item => !item.href).map(item => {
    const active = category === item.id || (!category && mappedOccasions[item.id] === occasion);
    return <Link key={item.id} href={`/koleksiyonlar?category=${item.id}`} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}>{c(item.key)}</Link>;
  })}{['teachers', 'mothers'].map(day => <Link key={day} href={`/koleksiyonlar?occasion=${day}`} className={!category && occasion === day ? 'active' : ''} aria-current={!category && occasion === day ? 'page' : undefined}>{o(day)}</Link>)}</div><button className="strip-arrow" onClick={() => scroll(1)} disabled={edges.end} aria-label={t('nextCategories')} aria-controls="catalog-categories"><Icon name="arrow"/></button></div>;
}
