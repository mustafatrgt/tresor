import type {ProductFlavor} from '@/lib/commerce/product-flavors';
import type {ProductFacts} from '@/lib/commerce/product-facts';
export const occasions = ['teachers', 'mothers', 'valentines', 'birthday', 'anniversary', 'babalar-gunu', 'doktorlar-gunu', 'hemsireler-gunu', 'kadinlar-gunu', 'eczacilar-gunu', 'dis-hekimleri-gunu', 'muhendisler-gunu', 'avukatlar-gunu', 'polisler-gunu', 'veteriner-hekimler-gunu', 'yilbasi', 'ramazan-bayrami', 'kurban-bayrami', 'mezuniyet', 'soz-nisan', 'dugun-nikah', 'dostluk-gunu', 'buyuklerimize-ozel'] as const;
export type Occasion = (typeof occasions)[number];
export const cheesecakeFlavors = ['raspberry', 'lemon', 'chocolate', 'pistachio', 'lotus', 'oreo', 'saltedCaramel', 'blueberry'] as const;
export const waffleTacoFlavors = ['classic', 'chocolateBanana', 'lotusDream', 'pistachioDream', 'bounty', 'forestFruits', 'snickers', 'appleCinnamon'] as const;
export const sanSebastianFlavors = ['classicMilk', 'darkOrange', 'pistachio', 'lotus', 'raspberry', 'snowWhite', 'lemon', 'ruby'] as const;
export const anadoluFlavors = ['strawberryFraisier', 'lemonPoppy', 'lotus', 'blackForest', 'darkChocolate', 'pistachioDream', 'redVelvet', 'classic'] as const;
export const tiramisuFlavors = ['classicItalian', 'lotus', 'pistachio', 'strawberry', 'lemon', 'caramelWalnut'] as const;
export type Product = {
  /** `addon`: plush toy, balloon, candle… sold only next to a main product, never listed on its own. */
  id: string; slug: string; kind: 'gift' | 'standard' | 'addon'; price: number | null;
  /** Address of the English page (/en/product/<slugEn>); without it the English page uses `slug`. */
  slugEn?: string | null;
  occasion: Occasion | null; image: string | null; gallery: readonly string[];
  size: 'small' | 'medium' | 'large' | null;
  categoryIds?: readonly string[];
  galleryAspectRatio?: string;
  galleryFit?: 'contain' | 'backdrop';
  details?: {namespace: string; specs: readonly string[]; flavors: readonly string[]; candleNote?: boolean; seasonalNote?: boolean;
    /** A photo of each flavour (same path form as `image`), shown on the flavour cards. */
    flavorImages?: Readonly<Record<string, string>>};
  /** Flavours entered in the panel (photo and name); when present they replace `details.flavors`. */
  flavors?: readonly ProductFlavor[];
  /** Struck-through "was" price; shown only while higher than price. */
  compareAtPrice?: number | null;
  /** Position in the best-seller ranking (1 = most popular), or null when unranked. */
  bestsellerRank?: number | null;
  /** When the product was added; used by "newest first". */
  createdAt?: string;
  /** Added in the last weeks; worked out on the server so every visitor sees the same label. */
  isNew?: boolean;
  /** Product weight, boxed weight, size, storage and the allergen declaration entered in the panel. */
  facts?: ProductFacts;
};
export const products: readonly Product[] = [
  {id: 'teacher', kind: 'gift', slug: 'iyi-ki-varsiniz-ogretmenim', price: 145000, occasion: 'teachers', image: 'box-teachers.webp', gallery: ['box-teacher-open.webp', 'box-teacher-closed.webp', 'scene-teachers.webp', 'box-teachers.webp'], size: 'medium'},
  {id: 'mother', kind: 'gift', slug: 'iyi-ki-varsin-canim-annem', price: 165000, occasion: 'mothers', image: 'box-mothers.webp', gallery: ['box-mothers.webp', 'scene-mothers.webp'], size: 'medium'},
  {id: 'valentine', kind: 'gift', slug: 'seni-cok-seviyorum', price: 185000, occasion: 'valentines', image: 'box-valentines.webp', gallery: ['box-valentines.webp', 'scene-valentines.webp'], size: 'large'},
  {id: 'baseCheesecake', kind: 'standard', slug: 'base-cheesecake', price: 194500, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'Cheesecake', specs: ['slices', 'servings', 'boxSize', 'weight'], flavors: cheesecakeFlavors, candleNote: true}},
  {id: 'waffleTaco', kind: 'standard', slug: 'waffle-taco', price: 224500, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'WaffleTaco', specs: ['pieces', 'servings', 'boxSize', 'weight'], flavors: waffleTacoFlavors}},
  {id: 'sanSebastianMagnum', kind: 'standard', slug: 'san-sebastian-magnum', price: 289000, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'SanSebastianMagnum', specs: ['pieces', 'boxSize', 'weight'], flavors: sanSebastianFlavors}},
  {id: 'anadolu', kind: 'standard', slug: 'anadolu', price: 190000, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'Anadolu', specs: ['boxSize', 'weight'], flavors: anadoluFlavors}},
  {id: 'tiramisu', kind: 'standard', slug: 'tiramisu', price: 209000, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'Tiramisu', specs: ['servings', 'boxSize', 'weight'], flavors: tiramisuFlavors}},
  {id: 'magnoliaClassic', kind: 'standard', slug: 'magnolia-klasik', price: 180000, occasion: null, image: 'magnolia-classic-open.webp', gallery: ['magnolia-classic-open.webp', 'magnolia-classic-closed.webp'], galleryAspectRatio: '1025 / 1534', galleryFit: 'backdrop', size: null, details: {namespace: 'MagnoliaClassic', specs: ['servings', 'weight'], flavors: []}},
  {id: 'magnoliaOreoChocolate', kind: 'standard', slug: 'magnolia-vin-oreo-cikolata', price: 180000, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'MagnoliaOreoChocolate', specs: ['servings', 'weight'], flavors: []}},
  {id: 'magnoliaPistachioRaspberry', kind: 'standard', slug: 'magnolia-vin-fistik-ahududu', price: 204500, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'MagnoliaPistachioRaspberry', specs: ['servings', 'weight'], flavors: []}},
  {id: 'magnoliaBanoffee', kind: 'standard', slug: 'magnolia-vin-banoffee', price: 204500, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'MagnoliaBanoffee', specs: ['servings', 'weight'], flavors: []}},
  {id: 'laJoieBearCelebration', kind: 'gift', slug: 'la-joie-ayicikli-kutlama-paketi', price: 539000, occasion: 'valentines', image: null, gallery: [], size: null, details: {namespace: 'LaJoieBearCelebration', specs: ['theme', 'packageSize', 'bear', 'balloons', 'anadolu'], flavors: []}},
  {id: 'mermaidTiramisuFlowersBalloon', kind: 'gift', slug: 'denizkizi-tiramisu-cicek-balon', price: 290000, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'MermaidTiramisuFlowersBalloon', specs: ['tiramisu', 'flowers', 'balloon'], flavors: [], seasonalNote: true}},
  {id: 'laJoieGirlBirthday', kind: 'gift', slug: 'la-joie-dogum-gunu-paketi-kiz-cocuk', price: 539000, occasion: 'birthday', image: null, gallery: [], size: null, details: {namespace: 'LaJoieGirlBirthday', specs: ['balloons', 'plush', 'anadolu'], flavors: []}},
  {id: 'magnoliaClassicHeartBalloon', kind: 'gift', slug: 'magnolia-vin-klasik-kalp-balon', price: 234500, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'MagnoliaClassicHeartBalloon', specs: ['dessert', 'balloon'], flavors: []}},
  {id: 'sanSebastianPandaFlowers', kind: 'gift', slug: 'san-sebastian-magnum-panda-ucan-balon-cicek', price: 479900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'SanSebastianPandaFlowers', specs: ['balloon', 'panda', 'dessert', 'flowers'], flavors: []}},
  {id: 'sanSebastianBouquet', kind: 'gift', slug: 'san-sebastian-buket-cicek', price: 308900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'SanSebastianBouquet', specs: ['dessert', 'flowers'], flavors: []}},
  {id: 'cheesecakeBouquetBearBalloon', kind: 'gift', slug: 'base-cheesecake-buket-cicek-pelus-ayicik-ucan-balon', price: 479900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'CheesecakeBouquetBearBalloon', specs: ['balloon', 'bear', 'flowers', 'dessert'], flavors: []}},
  {id: 'cheesecakeBouquet', kind: 'gift', slug: 'base-cheesecake-buket-cicek', price: 269900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'CheesecakeBouquet', specs: ['dessert', 'flowers'], flavors: [], seasonalNote: true}},
  {id: 'cheesecakeBear', kind: 'gift', slug: 'base-cheesecake-pelus-ayicik', price: 329900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'CheesecakeBear', specs: ['dessert', 'bear'], flavors: []}},
  {id: 'pinkStarBalloons', kind: 'gift', slug: 'pembe-yildiz-balon-koleksiyonu', price: 127500, occasion: null, image: 'pink-star-balloons.webp', gallery: ['pink-star-balloons.webp'], galleryAspectRatio: '1090 / 1443', size: null, details: {namespace: 'PinkStarBalloons', specs: ['color', 'shape'], flavors: []}},
  {id: 'chickBouquetBalloon', kind: 'gift', slug: 'civciv-buket-cicek-ucan-balon', price: 259900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'ChickBouquetBalloon', specs: ['chick', 'flowers', 'balloon'], flavors: [], seasonalNote: true}},
  {id: 'chickBouquet', kind: 'gift', slug: 'civciv-buket-cicek', price: 219900, occasion: null, image: null, gallery: [], size: null, details: {namespace: 'ChickBouquet', specs: ['plush', 'flowers'], flavors: [], seasonalNote: true}},
  {id: 'redHeartBalloon', kind: 'gift', slug: 'kalpli-ucan-balon-kirmizi', price: 41500, occasion: null, image: 'red-heart-balloon.webp', gallery: ['red-heart-balloon.webp'], galleryAspectRatio: '3 / 4', size: null, details: {namespace: 'RedHeartBalloon', specs: ['color', 'shape'], flavors: []}},
  {id: 'blueHeartStarBalloons', kind: 'gift', slug: 'mavi-kalp-yildiz-ucan-balon-koleksiyonu', price: 127500, occasion: null, image: 'blue-heart-star-balloons.webp', gallery: ['blue-heart-star-balloons.webp'], galleryAspectRatio: '1091 / 1442', size: null, details: {namespace: 'BlueHeartStarBalloons', specs: ['heart', 'stars'], flavors: []}},
  {id: 'rainbowBalloon', kind: 'gift', slug: 'gokkusagi-ucan-balon', price: 61900, occasion: null, image: 'rainbow-balloon.webp', gallery: ['rainbow-balloon.webp'], galleryAspectRatio: '1094 / 1438', size: null, details: {namespace: 'RainbowBalloon', specs: ['design'], flavors: []}},
  {id: 'catBalloons', kind: 'gift', slug: 'kedicik-ucan-balon-koleksiyonu', price: 109000, occasion: null, image: 'cat-balloons.webp', gallery: ['cat-balloons.webp'], galleryAspectRatio: '1106 / 1422', size: null, details: {namespace: 'CatBalloons', specs: ['design'], flavors: []}},
  {id: 'plushPanda', kind: 'gift', slug: 'pelus-panda', price: 129900, occasion: null, image: 'plush-panda.webp', gallery: ['plush-panda.webp'], galleryAspectRatio: '428 / 560', size: null, details: {namespace: 'PlushPanda', specs: ['design'], flavors: []}},
  {id: 'plushKangarooBalloons', kind: 'gift', slug: 'pelus-kanguru-ucan-balon-koleksiyonu', price: 269900, occasion: null, image: 'plush-kangaroo-balloons.webp', gallery: ['plush-kangaroo-balloons.webp'], galleryAspectRatio: '422 / 560', size: null, details: {namespace: 'PlushKangarooBalloons', specs: ['plush', 'balloons'], flavors: []}}
];
export function purchasable(product: Product) { return product.price !== null; }
export function getProduct(slug: string) { return products.find(p => p.slug === slug); }
const moneyFormat = (locale: string) => new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {style: 'currency', currency: 'TRY', maximumFractionDigits: 0});
export function money(cents: number, locale: string) {
  return moneyFormat(locale).format(cents / 100);
}
/** The same amount split into its parts (currency sign, figures, separators) for styled display. */
export function moneyParts(cents: number, locale: string) {
  return moneyFormat(locale).formatToParts(cents / 100);
}
export const boxSizes = {small: {price: 65000, capacity: 2}, medium: {price: 85000, capacity: 3}, large: {price: 105000, capacity: 4}} as const;
export const contents = {macarons: 45000, chocolate: 35000, flowers: 30000, candle: 25000, rose: 20000} as const;
export const colors = ['green', 'pink', 'red', 'burgundy'] as const;
export type BoxConfig = {occasion: Occasion; color: (typeof colors)[number]; size: keyof typeof boxSizes; contents: (keyof typeof contents)[]; message: string};
export function configPrice(config: BoxConfig) { return boxSizes[config.size].price + config.contents.reduce((sum, id) => sum + contents[id], 0); }
export function configImage(config: BoxConfig) {
  if (!['teachers','mothers','valentines','birthday','anniversary'].includes(config.occasion)) return 'categories/gifts.webp';
  return config.color === 'pink' ? 'box-mothers.webp' : config.color === 'red' ? 'box-valentines.webp' : 'box-teachers.webp';
}
export function validConfig(value: unknown): value is BoxConfig {
  if (!value || typeof value !== 'object') return false;
  const c = value as BoxConfig;
  return occasions.includes(c.occasion) && colors.includes(c.color) && Object.hasOwn(boxSizes, c.size) && Array.isArray(c.contents) && c.contents.length > 0 && c.contents.length <= boxSizes[c.size].capacity && new Set(c.contents).size === c.contents.length && c.contents.every(id => Object.hasOwn(contents, id)) && typeof c.message === 'string' && c.message.length <= 120;
}

export function productImageUrl(image: string) {return image.startsWith('/') || image.startsWith('https://') ? image : `/images/${image}`;}
