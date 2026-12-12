'use client';
import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';

const mappedOccasions: Record<string, string> = {'ogretmenler-gunu': 'teachers', 'anneler-gunu': 'mothers', 'sevgiliye-ozel': 'valentines', 'dogum-gunu': 'birthday', 'yil-donumu': 'anniversary'};

/**
 * Category chips for the catalogue. Each chip shows how many boxes it holds; empty categories stay out of the way
 * unless one is open. The strip scrolls sideways with soft edges, and arrows appear only where there is more to see.
 */
export function CategoryStrip({category, occasion, counts, total}: {category: string; occasion: string; counts: Record<string, number>; total: number}) {
  const t = useTranslations('Shop');
  const c = useTranslations('CategoryMenu');
  const n = useTranslations('Nav');
  const strip = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({start: true, end: true});
  const items = menuCategories.filter(item => !item.href).map(item => ({...item, active: category === item.id || (!category && mappedOccasions[item.id] === occasion)})).filter(item => item.active || (counts[item.id] ?? 0) > 0);
  const all = !category && !occasion;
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
    // Keep the open category in view after navigating straight to it.
    const selected = element.querySelector<HTMLElement>('[aria-current="page"]');
    if (selected) {
      const item = selected.getBoundingClientRect(), viewport = element.getBoundingClientRect();
      if (item.left < viewport.left || item.right > viewport.right) element.scrollLeft += item.left - viewport.left - viewport.width / 2 + item.width / 2;
    }
    update();
    return () => {observer.disconnect(); element.removeEventListener('scroll', update);};
  }, [category, occasion, items.length]);
  function scroll(direction: number) {
    const element = strip.current;
    element?.scrollBy({left: direction * element.clientWidth * .7, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  }
  return <div className="category-strip" data-start={edges.start || undefined} data-end={edges.end || undefined}>
    <button type="button" className="round-button strip-arrow strip-arrow-previous" onClick={() => scroll(-1)} tabIndex={-1} aria-hidden="true" aria-label={t('previousCategories')}><Icon name="arrow"/></button>
    <nav id="catalog-categories" className="category-chips" ref={strip} aria-label={n('categoriesTitle')}>
      <Link href="/koleksiyonlar" className="category-chip" aria-current={all ? 'page' : undefined}>{t('all')}<span className="category-chip-count">{total}</span></Link>
      {items.map(item => <Link key={item.id} href={{pathname: '/koleksiyonlar', query: {category: item.id}}} className="category-chip" aria-current={item.active ? 'page' : undefined}>{c(item.key)}<span className="category-chip-count">{counts[item.id] ?? 0}</span></Link>)}
    </nav>
    <button type="button" className="round-button strip-arrow strip-arrow-next" onClick={() => scroll(1)} tabIndex={-1} aria-hidden="true" aria-label={t('nextCategories')}><Icon name="arrow"/></button>
  </div>;
}
