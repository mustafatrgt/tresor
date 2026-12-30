'use client';
import {useLocale} from 'next-intl';
import {useCart} from './cart-provider';
import {maxBoxes} from '@/lib/box-limits';

export function BulkOrder({remaining}:{remaining:number}){
 const {whatsapp}=useCart();
 const tr=useLocale()==='tr';
 return <p className="field-hint" role="status">
  {tr?`Her ana üründen en fazla ${maxBoxes} kutu sipariş edebilirsiniz.`:`Up to ${maxBoxes} boxes per main product.`}{' '}
  {remaining===0?(tr?'Bu ürün için sınıra ulaştınız.':'Limit reached for this product.'):
   remaining<maxBoxes?(tr?`Sepete ${remaining} adet daha ekleyebilirsiniz.`:`You can add ${remaining} more.`):null}{' '}
  {whatsapp?<a href={whatsapp} target="_blank" rel="noopener noreferrer" style={{textDecoration:'underline'}}>
   {tr?'Toplu sipariş için WhatsApp’tan yazın':'Contact us on WhatsApp for bulk orders'}
  </a>:tr?'Toplu siparişler için WhatsApp hattımızdan bize ulaşın.':'Contact us on WhatsApp for bulk orders.'}
 </p>;
}
