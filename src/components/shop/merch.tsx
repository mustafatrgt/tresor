import {useLocale,useTranslations} from 'next-intl';
import {money,type Product} from '@/lib/catalog';
import {discountPercent,productBadges} from '@/lib/merchandising';
import {Icon} from '@/components/ui';

type Merch=Pick<Product,'price'|'compareAtPrice'|'bestsellerRank'|'isNew'>;

/** Discount, best-seller and new labels. Works in server and client components. */
export function ProductBadges({product,className='product-badges'}:{product:Merch;className?:string}){
 const t=useTranslations('Shop');
 const badges=productBadges(product);
 if(!badges.length)return null;
 return <ul className={className}>{badges.map(badge=><li key={badge.kind} className={`merch-badge merch-badge-${badge.kind}`}>
  {badge.kind==='bestseller'&&<Icon name="spark" width={12} height={12}/>}
  {badge.kind==='discount'?t('discountBadge',{percent:badge.percent}):badge.kind==='bestseller'?t('bestsellerBadge'):t('newBadge')}
 </li>)}</ul>;
}

/** Current price, with the earlier price struck through when the product is discounted. */
export function PriceTag({product,className='price-tag'}:{product:Pick<Product,'price'|'compareAtPrice'>;className?:string}){
 const t=useTranslations('Shop'),locale=useLocale();
 if(product.price===null)return <span className={`${className} price-pending`}>{t('pricePending')}</span>;
 const discounted=discountPercent(product)>0;
 return <span className={className}>
  {discounted&&<del><span className="sr-only">{t('wasPrice',{price:money(product.compareAtPrice!,locale)})}</span><span aria-hidden="true">{money(product.compareAtPrice!,locale)}</span></del>}
  <span className={discounted?'price-now price-sale':'price-now'}>{money(product.price,locale)}</span>
 </span>;
}
