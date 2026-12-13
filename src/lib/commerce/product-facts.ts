/**
 * Product facts: product weight, boxed weight, product size, storage advice and the allergen
 * declaration. Kept separate from the marketing copy so the shop, the app and labels all read the same values.
 * The database checks the same rules (store_private.valid_product_facts).
 */

/** The 14 allergens food labels in Türkiye and the EU must declare, in label order. */
export const allergens = ['gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soy', 'milk', 'nuts', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs'] as const;
export type Allergen = (typeof allergens)[number];
export type AllergenLevel = 'none' | 'contains' | 'traces';

export type ProductFacts = {
  /** Net weight of the product in grams. */
  weight?: number;
  /** Weight in its box with the packaging, in grams (used for shipping). */
  boxWeight?: number;
  /** Number of slices or pieces in the box; with the weight it gives the weight of one piece. */
  pieces?: number;
  /** Product width × length × height in centimetres. */
  size?: {w: number; l: number; h: number};
  storage?: {tr?: string; en?: string};
  /** Present only once the shop has checked the allergens; an empty list then means "none of the 14". */
  allergens?: {contains: Allergen[]; traces: Allergen[]};
};

const whole = (value: unknown, max: number) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max ? value : undefined;
const centimetres = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 300 && Math.round(value * 10) === value * 10 ? value : undefined;
const note = (value: unknown) => typeof value === 'string' && value.trim() && value.length <= 300 ? value.trim() : undefined;

/** Reads stored facts defensively: anything malformed is dropped rather than shown. */
export function readFacts(raw: unknown): ProductFacts {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const value = raw as Record<string, unknown>, facts: ProductFacts = {};
  const weight = whole(value.weight, 50000), boxWeight = whole(value.boxWeight, 50000);
  if (weight) facts.weight = weight;
  if (boxWeight) facts.boxWeight = boxWeight;
  const pieces = whole(value.pieces, 100);
  if (pieces) facts.pieces = pieces;
  const size = value.size as Record<string, unknown> | undefined;
  if (size && typeof size === 'object') {
    const w = centimetres(size.w), l = centimetres(size.l), h = centimetres(size.h);
    if (w && l && h) facts.size = {w, l, h};
  }
  const storage = value.storage as Record<string, unknown> | undefined;
  if (storage && typeof storage === 'object') {
    const tr = note(storage.tr), en = note(storage.en);
    if (tr || en) facts.storage = {...(tr ? {tr} : {}), ...(en ? {en} : {})};
  }
  const declared = value.allergens as Record<string, unknown> | undefined;
  if (declared && typeof declared === 'object' && Array.isArray(declared.contains) && Array.isArray(declared.traces)) {
    const contains = allergens.filter(a => (declared.contains as unknown[]).includes(a));
    const traces = allergens.filter(a => (declared.traces as unknown[]).includes(a) && !contains.includes(a));
    facts.allergens = {contains, traces};
  }
  return facts;
}

/** Turns the editor's form fields into facts, or names the first field that is out of range. */
export function factsFromForm(form: FormData): {facts: ProductFacts} | {error: string} {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const facts: ProductFacts = {};
  const number = (name: string, max: number) => {
    const raw = text(name);
    if (!raw) return undefined;
    const value = Number(raw.replace(',', '.'));
    return whole(value, max) ?? NaN;
  };
  for (const name of ['weight', 'boxWeight'] as const) {
    const value = number(name, 50000);
    if (Number.isNaN(value)) return {error: name};
    if (value) facts[name] = value;
  }
  const pieces = number('pieces', 100);
  if (Number.isNaN(pieces)) return {error: 'pieces'};
  if (pieces) facts.pieces = pieces;
  const sides = (['sizeW', 'sizeL', 'sizeH'] as const).map(name => text(name));
  if (sides.some(Boolean)) {
    const [w, l, h] = sides.map(raw => centimetres(Math.round(Number(raw.replace(',', '.')) * 10) / 10));
    if (!w || !l || !h) return {error: 'size'};
    facts.size = {w, l, h};
  }
  const tr = text('storageTr'), en = text('storageEn');
  if (tr.length > 300 || en.length > 300) return {error: 'storage'};
  if (tr || en) facts.storage = {...(tr ? {tr} : {}), ...(en ? {en} : {})};
  if (form.get('allergensChecked') === 'on') {
    const contains: Allergen[] = [], traces: Allergen[] = [];
    for (const allergen of allergens) {
      const level = String(form.get(`allergen_${allergen}`) ?? 'none');
      if (level === 'contains') contains.push(allergen);
      else if (level === 'traces') traces.push(allergen);
      else if (level !== 'none') return {error: 'allergens'};
    }
    facts.allergens = {contains, traces};
  }
  return {facts};
}

export const levelOf = (facts: ProductFacts, allergen: Allergen): AllergenLevel =>
  facts.allergens?.contains.includes(allergen) ? 'contains' : facts.allergens?.traces.includes(allergen) ? 'traces' : 'none';

/** "18 × 18 × 9 cm" with the locale's decimal mark. */
export function formatSize(size: NonNullable<ProductFacts['size']>, locale: string) {
  const n = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'tr-TR', {maximumFractionDigits: 1});
  return `${n.format(size.w)} × ${n.format(size.l)} × ${n.format(size.h)} cm`;
}

/** "850 g" or "1,2 kg". */
export function formatWeight(grams: number, locale: string) {
  const n = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : 'tr-TR', {maximumFractionDigits: 2});
  return grams >= 1000 ? `${n.format(grams / 1000)} kg` : `${n.format(grams)} g`;
}

/** The weight of one piece, when the box has more than one and both numbers are known. */
export const pieceWeight = (facts: ProductFacts) => facts.weight && facts.pieces && facts.pieces > 1 ? Math.round(facts.weight / facts.pieces) : undefined;

export const hasMeasures = (facts: ProductFacts) => Boolean(facts.weight || facts.boxWeight || facts.pieces || facts.size);
