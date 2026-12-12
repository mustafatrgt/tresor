'use client';
import {useLocale, useTranslations} from 'next-intl';
import {useState} from 'react';
import Image from 'next/image';
import {useSearchParams} from 'next/navigation';
import {Link} from '@/i18n/navigation';
import {money, productImageUrl, type Product} from '@/lib/catalog';
import {setCartId, setSaving, type ProductSet} from '@/lib/sets';
import {DeliverySelector} from './delivery-selector';
import {useDelivery} from './delivery-provider';
import {useCart} from './cart-provider';
import {Icon} from '@/components/ui';
type Props = {product: Product; sets?: readonly ProductSet[]; addons?: readonly Product[]; initialSet?: string | null};

/** Package choice (the box alone or one of its sets), optional add-ons, delivery and gift note. */
export function ProductOptions({product, sets = [], addons = [], initialSet = null}: Props) {
  const delivery = useDelivery(); const t = useTranslations('Shop'); const u = useTranslations('Purchase'); const p = useTranslations('Products'); const locale = useLocale();
  const {add, ready, bag} = useCart();
  const [message, setMessage] = useState(''); const [quantity, setQuantity] = useState(1);
  const [setId, setSetId] = useState<string | null>(sets.some(set => set.id === initialSet) ? initialSet : null);
  const [extras, setExtras] = useState<string[]>([]);
  const chosen = sets.find(set => set.id === setId) ?? null;
  // Add-ons already inside the chosen set are not offered again.
  const offered = addons.filter(addon => addon.price !== null && !chosen?.items.some(item => item.addonId === addon.id));
  const picked = offered.filter(addon => extras.includes(addon.id));
  const unit = chosen ? chosen.price : product.price;
  const total = unit === null ? null : unit * quantity + picked.reduce((sum, addon) => sum + (addon.price ?? 0), 0);
  const toggle = (id: string) => setExtras(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const buy = () => {
    if (unit === null || !delivery.complete) return;
    add({productId: chosen ? setCartId(chosen.id) : product.id, quantity, message}, {product: product.id});
    for (const addon of picked) add({productId: addon.id, quantity: 1, message: ''}, {notify: false});
    setExtras([]);
  };
  return <div className="product-options">
    {sets.length > 0 && <fieldset className="package-picker">
      <legend>{u('packageTitle')}</legend>
      <label className="package-option">
        <input type="radio" name={`package-${product.id}`} checked={!chosen} onChange={() => setSetId(null)}/>
        <span className="package-copy"><strong>{u('packageOnly')}</strong><small>{p.raw(`${product.id}.name`)}</small></span>
        <span className="package-price">{product.price !== null && money(product.price, locale)}</span>
      </label>
      {sets.map(set => {
        const saving = setSaving(set, bag);
        return <label className="package-option" key={set.id}>
          <input type="radio" name={`package-${product.id}`} checked={chosen?.id === set.id} onChange={() => setSetId(set.id)}/>
          <span className="package-copy"><strong>{p.raw(`${setCartId(set.id)}.name`)}</strong><small>{p.raw(`${setCartId(set.id)}.summary`)}</small></span>
          <span className="package-price">{saving && <s>{money(saving.parts, locale)}</s>}{money(set.price, locale)}{saving && <em>{u('packageSaving', {percent: saving.percent})}</em>}</span>
        </label>;
      })}
    </fieldset>}
    {offered.length > 0 && <fieldset className="addon-picker">
      <legend>{u('addonsTitle')}</legend>
      <p className="field-hint">{u('addonsHint')}</p>
      <div className="addon-grid">{offered.map(addon => <label className="addon-option" key={addon.id}>
        <input type="checkbox" checked={extras.includes(addon.id)} onChange={() => toggle(addon.id)}/>
        <span className="addon-thumb">{addon.image ? <Image src={productImageUrl(addon.image)} alt="" fill sizes="56px"/> : <Icon name="gift"/>}</span>
        <span className="addon-copy"><strong>{p.raw(`${addon.id}.name`)}</strong><small>+{money(addon.price ?? 0, locale)}</small></span>
      </label>)}</div>
    </fieldset>}
    <DeliverySelector/>
    <label className="field"><span>{t('message')}</span><textarea rows={3} maxLength={120} value={message} onChange={e => setMessage(e.target.value)} aria-describedby="message-hint"/><span className="field-hint" id="message-hint">{t('messageHint')} <span>{message.length}/120</span></span></label>
    <div className="purchase-row"><label className="quantity-select"><span className="sr-only">{t('quantity')}</span><select value={quantity} onChange={e => setQuantity(Number(e.target.value))}>{Array.from({length: 20}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label><button disabled={!ready || !delivery.ready || !delivery.complete || total === null} className="button" onClick={buy}>{total === null ? t('pricePending') : `${t('add')} — ${money(total, locale)}`}<Icon name="bag"/></button></div>
    {product.kind === 'gift' && !product.details && <Link className="text-link" href={{pathname: '/kutunu-tasarla', query: {occasion: product.occasion}}}>{t('customize')}<Icon name="arrow"/></Link>}
  </div>;
}

/** Same as ProductOptions, with the set named in `?set=` chosen (links from the home page's set cards). */
export function ProductOptionsFromUrl(props: Omit<Props, 'initialSet'>) {
  return <ProductOptions {...props} initialSet={useSearchParams().get('set')}/>;
}
