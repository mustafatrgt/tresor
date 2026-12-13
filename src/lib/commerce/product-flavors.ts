import {allergens, type Allergen} from './product-facts';

/**
 * Product flavours: the photo, name, a short line of what is in each flavour of a box and the legal allergens that
 * flavour contains, shown on the product page and edited in the panel. The database checks the same rules
 * (store_private.valid_product_flavors).
 */
export type ProductFlavor = {name: {tr: string; en: string}; note: {tr: string; en: string}; allergens: Allergen[]; image: string | null};

export const MAX_FLAVORS = 16, FLAVOR_NAME_LIMIT = 60, FLAVOR_NOTE_LIMIT = 200;

const flavorImage = /^(https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/product-media\/[A-Za-z0-9_-]+\/flavor-[a-f0-9-]{36}\.(webp|jpg|png)|showcase\/flavors\/[A-Za-z0-9-]+\.webp)$/;
export const isFlavorImage = (value: string) => flavorImage.test(value);

/** Reads stored flavours defensively: anything malformed is dropped rather than shown. */
export function readFlavors(raw: unknown): ProductFlavor[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_FLAVORS).flatMap(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const {name, note, allergens: declared, image} = item as Record<string, unknown>;
    if (!name || typeof name !== 'object' || Array.isArray(name)) return [];
    const tr = (name as Record<string, unknown>).tr, en = (name as Record<string, unknown>).en;
    if (typeof tr !== 'string' || !tr.trim()) return [];
    const notes = note && typeof note === 'object' && !Array.isArray(note) ? note as Record<string, unknown> : {};
    const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
    return [{name: {tr: tr.trim(), en: text(en)}, note: {tr: text(notes.tr), en: text(notes.en)}, allergens: readAllergens(declared), image: typeof image === 'string' && isFlavorImage(image) ? image : null}];
  });
}

/** The flavour's name in the shop's language; English falls back to Turkish until it is translated. */
export const flavorName = (flavor: ProductFlavor, locale: string) => (locale === 'en' && flavor.name.en) || flavor.name.tr;

/** The known allergens in the given list, once each and in label order. */
export const readAllergens = (raw: unknown): Allergen[] => Array.isArray(raw) ? allergens.filter(allergen => raw.includes(allergen)) : [];

/** What is in the flavour, in the shop's language; English falls back to Turkish. Empty when none was entered. */
export const flavorNote = (flavor: ProductFlavor, locale: string) => (locale === 'en' && flavor.note.en) || flavor.note.tr;

/** The stored form: a note is kept only when it has text, so flavours without one stay as before. */
export const storedFlavor = (flavor: ProductFlavor) => ({name: flavor.name, ...(flavor.note.tr || flavor.note.en ? {note: flavor.note} : {}),
  ...(flavor.allergens.length ? {allergens: flavor.allergens} : {}), image: flavor.image});
