import 'server-only';
import {cache} from 'react';
import {getTranslations} from 'next-intl/server';
import {storeCatalogue} from '@/lib/commerce/catalogue';
import {purchasable} from '@/lib/catalog';
import {readPickupDiscount} from '@/lib/delivery';
import {storeSettings} from '@/lib/settings';
import {boxBuilderEnabled} from '@/lib/features';
import {parseBlocks, plainText, resolveText, type Block} from '@/lib/rich-text';
import {money} from '@/lib/catalog';

/**
 * What a sentence in the page copy may depend on ([[if:key]] in messages). A product counts when it is listed and
 * has a price; it is recognised by its id or by its Turkish name, so a product re-entered in the panel under a new
 * id still counts. `contains` matches any product whose name includes the word.
 */
const productNeeds: Record<string, {ids: string[]; names: string[]; contains?: string}> = {
  baseCheesecake: {ids: ['baseCheesecake'], names: ['Base Cheesecake']},
  sanSebastianMagnum: {ids: ['sanSebastianMagnum'], names: ['San Sebastian Magnum']},
  tiramisu: {ids: ['tiramisu'], names: ['Tiramisu']},
  waffleTaco: {ids: ['waffleTaco'], names: ['Waffle Taco']},
  anadolu: {ids: ['anadolu'], names: ['Anadolu']},
  sanSebastianBouquet: {ids: ['sanSebastianBouquet'], names: ['San Sebastian + Buket Çiçek']},
  cheesecakeBouquet: {ids: ['cheesecakeBouquet'], names: ['Base Cheesecake + Buket Çiçek']},
  cheesecakeBouquetBearBalloon: {ids: ['cheesecakeBouquetBearBalloon'], names: ['Base Cheesecake, Buket Çiçek, Peluş Ayıcık, Uçan Balon']},
  chickBouquet: {ids: ['chickBouquet'], names: ['Civciv + Buket Çiçek']},
  laJoieBirthday: {ids: ['laJoieGirlBirthday'], names: ['La Joie Doğum Günü Paketi', 'La Joie Doğum Günü Paketi Kız Çocuk']},
  redHeartBalloon: {ids: ['redHeartBalloon'], names: ['Kalpli Uçan Balon Kırmızı']},
  mother: {ids: ['mother'], names: ['İyi ki Varsın Canım Annem']},
  teacher: {ids: ['teacher'], names: ['İyi ki Varsınız Öğretmenim']},
  kokina: {ids: [], names: [], contains: 'kokina'}
};

const normalize = (value: string) => value.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();

/** Every condition the page copy can name, worked out once per request. */
export const contentConditions = cache(async () => {
  const [{products}, settings, names] = await Promise.all([storeCatalogue(), storeSettings(), getTranslations({locale: 'tr', namespace: 'Products'})]);
  const onSale = products.filter(purchasable).map(product => ({id: product.id, name: normalize(names.has(`${product.id}.name`) ? String(names.raw(`${product.id}.name`)) : '')}));
  const discount = readPickupDiscount(settings.pickup_discount_cents);
  const met = new Set<string>();
  if (discount > 0) met.add('discount');
  if (boxBuilderEnabled) met.add('builder');
  for (const [key, need] of Object.entries(productNeeds)) {
    const wanted = need.names.map(normalize), word = need.contains && normalize(need.contains);
    if (onSale.some(product => need.ids.includes(product.id) || wanted.includes(product.name) || (word && product.name.includes(word)))) met.add(key);
  }
  return {met, discount};
});

/** The conditions the copy names that do not hold now, for reports and checks. */
export async function unmetConditions() {
  const {met} = await contentConditions();
  return ['discount', 'builder', ...Object.keys(productNeeds)].filter(key => !met.has(key));
}

type RawSection = {title: string; body: string};
type RawFaq = {q: string; a: string};
type RawContent = {title: string; description: string; h1: string; intro: string; sections?: RawSection[]; faq?: RawFaq[]; closing?: string};

export type PageContent = {
  title: string; description: string; h1: string;
  intro: Block[]; sections: {title: string; blocks: Block[]}[]; closing: Block[];
  faq: {question: string; answer: string}[];
};

/** A page's copy from messages (`namespace`.`key`), with conditions applied and placeholders filled. */
export async function pageContent(locale: string, namespace: string, key: string): Promise<PageContent | null> {
  const t = await getTranslations({locale, namespace});
  if (!t.has(`${key}.h1`)) return null;
  const raw = t.raw(key) as RawContent;
  const {met, discount} = await contentConditions();
  const values = {discount: locale === 'en' ? money(discount, 'en') : `${new Intl.NumberFormat('tr-TR').format(discount / 100)} TL`};
  const resolve = (text: string | undefined) => resolveText(text ?? '', condition => met.has(condition), values);
  return {
    title: raw.title, description: raw.description, h1: raw.h1,
    intro: parseBlocks(resolve(raw.intro)),
    sections: (raw.sections ?? []).map(section => ({title: section.title, text: resolve(section.body)})).filter(section => section.text).map(section => ({title: section.title, blocks: parseBlocks(section.text)})),
    closing: parseBlocks(resolve(raw.closing)),
    faq: (raw.faq ?? []).map(item => ({question: item.q, answer: plainText(resolve(item.a))})).filter(item => item.answer)
  };
}
