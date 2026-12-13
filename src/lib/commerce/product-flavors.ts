/**
 * Product flavours: the photo and name of each flavour in a box, shown as medallions under the product's
 * description and edited in the panel. The database checks the same rules (store_private.valid_product_flavors).
 */
export type ProductFlavor = {name: {tr: string; en: string}; image: string | null};

export const MAX_FLAVORS = 16, FLAVOR_NAME_LIMIT = 60;

const flavorImage = /^(https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/product-media\/[A-Za-z0-9_-]+\/flavor-[a-f0-9-]{36}\.(webp|jpg|png)|showcase\/flavors\/[A-Za-z0-9-]+\.webp)$/;
export const isFlavorImage = (value: string) => flavorImage.test(value);

/** Reads stored flavours defensively: anything malformed is dropped rather than shown. */
export function readFlavors(raw: unknown): ProductFlavor[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_FLAVORS).flatMap(item => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const {name, image} = item as Record<string, unknown>;
    if (!name || typeof name !== 'object' || Array.isArray(name)) return [];
    const tr = (name as Record<string, unknown>).tr, en = (name as Record<string, unknown>).en;
    if (typeof tr !== 'string' || !tr.trim()) return [];
    return [{name: {tr: tr.trim(), en: typeof en === 'string' ? en.trim() : ''}, image: typeof image === 'string' && isFlavorImage(image) ? image : null}];
  });
}

/** The flavour's name in the shop's language; English falls back to Turkish until it is translated. */
export const flavorName = (flavor: ProductFlavor, locale: string) => (locale === 'en' && flavor.name.en) || flavor.name.tr;
