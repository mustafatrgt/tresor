import type {ProductFlavor} from '@/lib/commerce/product-flavors';
import type {ProductFacts} from '@/lib/commerce/product-facts';
export const occasions = ['teachers', 'mothers', 'valentines', 'birthday', 'anniversary', 'babalar-gunu', 'doktorlar-gunu', 'hemsireler-gunu', 'kadinlar-gunu', 'eczacilar-gunu', 'dis-hekimleri-gunu', 'muhendisler-gunu', 'avukatlar-gunu', 'polisler-gunu', 'veteriner-hekimler-gunu', 'yilbasi', 'ramazan-bayrami', 'kurban-bayrami', 'mezuniyet', 'soz-nisan', 'dugun-nikah', 'dostluk-gunu', 'buyuklerimize-ozel'] as const;
export type Occasion = (typeof occasions)[number];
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
export function purchasable(product: Product) { return product.price !== null; }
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
export function configImage() { return 'categories/gifts.webp'; }
export function validConfig(value: unknown): value is BoxConfig {
  if (!value || typeof value !== 'object') return false;
  const c = value as BoxConfig;
  return occasions.includes(c.occasion) && colors.includes(c.color) && Object.hasOwn(boxSizes, c.size) && Array.isArray(c.contents) && c.contents.length > 0 && c.contents.length <= boxSizes[c.size].capacity && new Set(c.contents).size === c.contents.length && c.contents.every(id => Object.hasOwn(contents, id)) && typeof c.message === 'string' && c.message.length <= 120;
}

export function productImageUrl(image: string) {return image.startsWith('/') || image.startsWith('https://') ? image : `/images/${image}`;}
