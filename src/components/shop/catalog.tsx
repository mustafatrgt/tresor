'use client';
import {useTranslations} from 'next-intl';
import {useMemo, useState} from 'react';
import {useCart} from './cart-provider';
import {CategoryStrip} from './category-strip';
import {ProductCard} from './product-card';
import {ProductGrid} from './product-grid';
import {SortControl,type SortOrder} from './sort-control';
import {sortProducts} from '@/lib/merchandising';
import {Link} from '@/i18n/navigation';
import {menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
export function Catalog({initialOccasion = '', category = ''}: {initialOccasion?: string; category?: string}) {
  const {catalogue:products} = useCart();
  const t = useTranslations('Shop'); const c = useTranslations('CategoryMenu'); const selectedCategory = menuCategories.find(item => item.id === category); const n = useTranslations('Nav');
  const [occasion, setOccasion] = useState(initialOccasion); const [sort, setSort] = useState<SortOrder>('featured');

  function choose(value: string) {setOccasion(value); const url = new URL(window.location.href); if (value) url.searchParams.set('occasion', value); else url.searchParams.delete('occasion'); window.history.replaceState({}, '', url);}
  const filtered = useMemo(() => sortProducts(products.filter(product => (!selectedCategory || (product.categoryIds?.includes(selectedCategory.id) ?? selectedCategory.productIds.includes(product.id))) && (category !== 'douceurs' || product.kind === 'standard') && (!occasion || product.occasion === occasion)), sort), [products, occasion, sort, selectedCategory, category]);
  // How many boxes each category holds, by the same rule the filter uses.
  const counts = useMemo(() => Object.fromEntries(menuCategories.map(item => [item.id, products.filter(product => product.categoryIds?.includes(item.id) ?? item.productIds.includes(product.id)).length])), [products]);
  // The filters and the sort share one row under the colonnade's architrave; the active chip already shows
  // how many boxes there are, so the count is only announced to screen readers.
  const header = <><div className="catalog-bar"><CategoryStrip category={category} occasion={occasion} counts={counts} total={products.length}/><SortControl value={sort} onChange={setSort}/></div><p className="catalog-count" role="status">{t('results', {count: filtered.length})}</p>{category === 'fleurs' && <p className="notice">{t('noCategory')}</p>}</>;
  return <><ProductGrid header={header} empty={filtered.length ? undefined : <div className="empty-state"><Icon name="search"/><h2>{selectedCategory && !selectedCategory.productIds.length ? c('empty') : t('empty')}</h2>{selectedCategory ? <Link className="button" href="/koleksiyonlar">{t('reset')}</Link> : <button className="button" onClick={() => {choose('');}}>{t('reset')}</button>}<Link className="text-link" href="/kutunu-tasarla">{n('boxes')} →</Link></div>}>{filtered.map(product => <ProductCard headingLevel="h2" key={product.id} product={product}/>)}</ProductGrid><p className="preview-note">{t('preview')}</p></>;
}
