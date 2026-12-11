'use client';
import {useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {useCart} from './cart-provider';
import {useFavorites} from './favorites-provider';
import {ProductCard} from './product-card';
import {ProductGrid} from './product-grid';

export function FavoritesList(){
 const {ids,ready}=useFavorites(),{catalogue}=useCart(),t=useTranslations('Favorites');
 if(!ready)return <div className="cart-loading" role="status">{t('load')}</div>;
 const products=ids.map(id=>catalogue.find(p=>p.id===id)).filter(p=>p!==undefined);
 if(!products.length)return <div className="empty-state"><Icon name="heart"/><h2>{t('emptyTitle')}</h2><p>{t('emptyText')}</p><Link href="/koleksiyonlar" className="button">{t('browse')}<Icon name="arrow"/></Link></div>;
 return <><p className="muted">{t('count',{count:products.length})} · {t('saved')}</p><ProductGrid>{products.map(product=><ProductCard key={product.id} product={product}/>)}</ProductGrid></>;
}
