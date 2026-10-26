export const occasions = ['teachers', 'mothers', 'valentines', 'birthday', 'anniversary'] as const;
export type Occasion = (typeof occasions)[number];
export const products = [
  {id: 'teacher', slug: 'iyi-ki-varsiniz-ogretmenim', price: 145000, occasion: 'teachers', image: 'box-teachers.webp', gallery: ['box-teacher-open.webp', 'box-teacher-closed.webp', 'scene-teachers.webp', 'box-teachers.webp'], size: 'medium'},
  {id: 'mother', slug: 'iyi-ki-varsin-canim-annem', price: 165000, occasion: 'mothers', image: 'box-mothers.webp', gallery: ['box-mothers.webp', 'scene-mothers.webp'], size: 'medium'},
  {id: 'valentine', slug: 'seni-cok-seviyorum', price: 185000, occasion: 'valentines', image: 'box-valentines.webp', gallery: ['box-valentines.webp', 'scene-valentines.webp'], size: 'large'}
] as const;
export type Product = (typeof products)[number];
export function getProduct(slug: string) { return products.find(p => p.slug === slug); }
export function money(cents: number, locale: string) {
  return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {style: 'currency', currency: 'TRY', maximumFractionDigits: 0}).format(cents / 100);
}
export const boxSizes = {small: {price: 65000, capacity: 2}, medium: {price: 85000, capacity: 3}, large: {price: 105000, capacity: 4}} as const;
export const contents = {macarons: 45000, chocolate: 35000, flowers: 30000, candle: 25000, rose: 20000} as const;
export const colors = ['green', 'pink', 'red', 'burgundy'] as const;
export type BoxConfig = {occasion: Occasion; color: (typeof colors)[number]; size: keyof typeof boxSizes; contents: (keyof typeof contents)[]; message: string};
export function configPrice(config: BoxConfig) { return boxSizes[config.size].price + config.contents.reduce((sum, id) => sum + contents[id], 0); }
export function configImage(config: BoxConfig) {
  return config.color === 'pink' ? 'box-mothers.webp' : config.color === 'red' ? 'box-valentines.webp' : 'box-teachers.webp';
}
export function validConfig(value: unknown): value is BoxConfig {
  if (!value || typeof value !== 'object') return false;
  const c = value as BoxConfig;
  return occasions.includes(c.occasion) && colors.includes(c.color) && Object.hasOwn(boxSizes, c.size) && Array.isArray(c.contents) && c.contents.length > 0 && c.contents.length <= boxSizes[c.size].capacity && new Set(c.contents).size === c.contents.length && c.contents.every(id => Object.hasOwn(contents, id)) && typeof c.message === 'string' && c.message.length <= 120;
}
