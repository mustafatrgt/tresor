import Image from 'next/image';
import {Icon} from '@/components/ui';

export type OrderLine = {name: string; quantity: number; image?: string | null};

/** Sipariş kalemleri: küçük ürün fotoğrafı, adı ve adedi. Fotoğrafı olmayan kalemde marka çerçevesi görünür. */
export function OrderItems({items}: {items: OrderLine[]}) {
  return <ul className="order-items">{items.map((item, index) => <li key={index}>
    <span className="order-item-photo">{item.image ? <Image src={item.image} alt="" fill sizes="64px"/> : <Icon name="gift"/>}</span>
    <span className="order-item-name">{item.name}</span>
    <span className="order-item-quantity">× {item.quantity}</span>
  </li>)}</ul>;
}
