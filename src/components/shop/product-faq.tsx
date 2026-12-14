import {getTranslations} from 'next-intl/server';
import {FaqSection, type FaqItem} from './faq';
import {money} from '@/lib/catalog';
import {readPickupDiscount, type DeliveryArea} from '@/lib/delivery';
import {storeSettings} from '@/lib/settings';
import type {Allergen} from '@/lib/commerce/product-facts';
import {JsonLd, siteUrl} from '@/lib/seo';

export type {FaqItem} from './faq';

/**
 * Ordering and delivery questions every page can answer, from the shop's own data: the same-day cut-off, the open
 * delivery areas and the pickup discount. With `name` the same-day question names the product.
 */
export async function orderingFaq({locale, deadline, areas, name}: {locale: string; deadline: string | null; areas: readonly DeliveryArea[]; name?: string}): Promise<FaqItem[]> {
  const t = await getTranslations('ProductFaq'), pickupDiscount = readPickupDiscount((await storeSettings()).pickup_discount_cents);
  const list = listFormat(locale);
  const cities = [...new Set(areas.map(a => a.city))];
  const coverage = cities.map(city => t('cityDistricts', {city, districts: list([...new Set(areas.filter(a => a.city === city).map(a => a.district))])})).join('; ');
  const items: FaqItem[] = [];
  if (deadline) items.push({id: 'same-day', question: name ? t('sameDay.q', {name}) : t('sameDay.general'), answer: t('sameDay.a', {time: deadline})});
  if (areas.length) items.push({id: 'areas', question: t('areas.q'), answer: t('areas.a', {coverage})});
  items.push({id: 'pickup', question: t('pickup.q'), answer: pickupDiscount ? t('pickup.a', {discount: money(pickupDiscount, locale)}) : t('pickup.aPlain')});
  items.push({id: 'note', question: t('note.q'), answer: t('note.a')});
  items.push({id: 'tracking', question: t('tracking.q'), answer: t('tracking.a')});
  return items;
}

/** "a, b and c" in the page's language. */
export function listFormat(locale: string) {
  const format = new Intl.ListFormat(locale === 'tr' ? 'tr' : 'en-GB', {style: 'long', type: 'conjunction'});
  return (items: readonly string[]) => format.format(items);
}

/** FAQPage structured data for search engines, from the questions shown on the page. */
export function FaqJsonLd({items}: {items: readonly FaqItem[]}) {
  return siteUrl ? <JsonLd data={{'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(item => ({'@type': 'Question', name: item.question, acceptedAnswer: {'@type': 'Answer', text: item.answer}}))}}/> : null;
}

type Props = {
  name: string; locale: string;
  /** Latest order time for same-day delivery ("17:00"), or null when no delivery windows are set. */
  deadline: string | null;
  areas: readonly DeliveryArea[];
  /** Flavour names, for the showcase boxes. */
  flavors?: readonly string[];
  allergens?: {contains: readonly Allergen[]; traces: readonly Allergen[]};
  storage?: string;
};

/**
 * Questions buyers ask before ordering a gift, answered from the shop's own data (cut-off time, open delivery areas,
 * flavours, allergens, storage), so an answer changes when the data does. A question without data is left out.
 * The same answers go into FAQPage structured data for search engines.
 */
export async function ProductFaq({name, locale, deadline, areas, flavors = [], allergens, storage}: Props) {
  const t = await getTranslations('ProductFaq'), al = await getTranslations('Allergens'), list = listFormat(locale);
  const names = (keys: readonly Allergen[]) => list(keys.map(key => al(`${key}.name`)));
  const ordering = await orderingFaq({locale, deadline, areas, name});
  const product: FaqItem[] = [];
  if (flavors.length) product.push({id: 'flavors', question: t('flavors.q', {name}), answer: t('flavors.a', {count: flavors.length, flavors: list(flavors)})});
  if (allergens && (allergens.contains.length || allergens.traces.length)) product.push({id: 'allergens', question: t('allergens.q', {name}), answer: [
    allergens.contains.length ? t('allergens.contains', {list: names(allergens.contains)}) : '',
    allergens.traces.length ? t('allergens.traces', {list: names(allergens.traces)}) : ''
  ].filter(Boolean).join(' ')});
  if (storage) product.push({id: 'storage', question: t('storage.q', {name}), answer: storage});
  // Delivery first (what a gift buyer asks before anything), then this product, then the note and tracking.
  const split = ordering.findIndex(item => item.id === 'note');
  const items = [...ordering.slice(0, split), ...product, ...ordering.slice(split)];

  return <>
    <FaqSection id="faq-title" eyebrow={name} title={t('title')} text={t('more')} items={items}
      link={{href: {pathname: '/yardim', hash: 'iletisim'}, label: t('contact'), icon: 'mail'}}/>
    <FaqJsonLd items={items}/>
  </>;
}
