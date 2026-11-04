'use client';
import {useTranslations} from 'next-intl';
import {useMemo, useState} from 'react';
import {useCart} from './cart-provider';
import {CategoryStrip} from './category-strip';
import {ProductCard} from './product-card';
import {Link} from '@/i18n/navigation';
import {menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
export function Catalog({initialOccasion = '', category = ''}: {initialOccasion?: string; category?: string}) {
  const {catalogue:products} = useCart();
  const t = useTranslations('Shop'); const c = useTranslations('CategoryMenu'); const selectedCategory = menuCategories.find(item => item.id === category); const n = useTranslations('Nav');
  const [occasion, setOccasion] = useState(initialOccasion); const [sort, setSort] = useState('featured');

  function choose(value: string) {setOccasion(value); const url = new URL(window.location.href); if (value) url.searchParams.set('occasion', value); else url.searchParams.delete('occasion'); window.history.replaceState({}, '', url);}
  const filtered = useMemo(() => products.filter(product => (!selectedCategory || (product.categoryIds?.includes(selectedCategory.id) ?? selectedCategory.productIds.includes(product.id))) && (category !== 'douceurs' || product.kind === 'standard') && (!occasion || product.occasion === occasion)).sort((a, b) => a.price === null ? (b.price === null ? 0 : 1) : b.price === null ? -1 : sort === 'priceAsc' ? a.price - b.price : sort === 'priceDesc' ? b.price - a.price : 0), [products, occasion, sort, selectedCategory, category]);
  return <><div className="catalog-tools"><label className="sort-field"><span>{t('sort')}</span><span className="sort-select-wrap"><svg className="sort-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6"/></svg><select value={sort} onChange={e => setSort(e.target.value)}>{['featured', 'priceAsc', 'priceDesc'].map(key => <option key={key} value={key}>{t(key)}</option>)}</select><svg className="sort-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg></span></label></div><CategoryStrip category={category} occasion={occasion}/>{category === 'fleurs' && <p className="notice">{t('noCategory')}</p>}<p className="result-count" role="status">{t('results', {count: filtered.length})}</p>{filtered.length ? <div className="product-grid">{filtered.map(product => <ProductCard headingLevel="h2" key={product.id} product={product}/>)}</div> : <div className="empty-state"><Icon name="search"/><h2>{selectedCategory && !selectedCategory.productIds.length ? c('empty') : t('empty')}</h2>{selectedCategory ? <Link className="button" href="/koleksiyonlar">{t('reset')}</Link> : <button className="button" onClick={() => {choose('');}}>{t('reset')}</button>}<Link className="text-link" href="/kutunu-tasarla">{n('boxes')} →</Link></div>}<p className="preview-note">{t('preview')}</p></>;
}
