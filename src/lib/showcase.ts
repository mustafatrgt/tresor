import type {Product} from './catalog';

/**
 * Temporary storefront showcase for the four new gift boxes, shown until they are entered in the panel.
 *
 * Each box borrows an existing product row, so its price, cart and test checkout keep working against the
 * live database; only what the shop shows (name, slug, photos, flavours) changes. The other desserts and
 * dessert bundles are hidden from the shop, not archived. To remove: delete this file, its call in
 * `lib/commerce/catalogue.ts`, the `Showcase` spread in `i18n/request.ts`, the `Showcase*` message
 * namespaces and `public/images/showcase/`.
 */
type ShowcaseBox = {id: string; slug: string; photos: number; flavors: readonly string[]};

const boxes: readonly ShowcaseBox[] = [
  {id: 'tiramisu', slug: 'dolce', photos: 6, flavors: ['darkChocolate', 'tiramisu', 'pistachio', 'saltedCaramel', 'strawberry', 'forestFruits']},
  {id: 'baseCheesecake', slug: 'kaleido', photos: 5, flavors: ['strawberry', 'mango', 'pistachio', 'blueberry', 'lemon', 'saltedCaramel', 'vanilla', 'darkChocolate']},
  {id: 'anadolu', slug: 'fiesta', photos: 5, flavors: ['lemon', 'darkChocolate', 'crumble', 'strawberry', 'pistachio', 'caramelHazelnut', 'raspberry', 'tiramisu']},
  {id: 'sanSebastianMagnum', slug: 'votre-palais', photos: 6, flavors: ['strawberryCream', 'tiramisu', 'blueberry', 'pistachio', 'darkChocolate']}
];

/** Desserts and dessert bundles that the four boxes replace. */
const hidden = new Set([
  'waffleTaco', 'magnoliaClassic', 'magnoliaOreoChocolate', 'magnoliaPistachioRaspberry', 'magnoliaBanoffee',
  'cheesecakeBear', 'cheesecakeBouquet', 'cheesecakeBouquetBearBalloon', 'sanSebastianBouquet', 'sanSebastianPandaFlowers',
  'magnoliaClassicHeartBalloon', 'laJoieGirlBirthday', 'laJoieBearCelebration', 'mermaidTiramisuFlowersBalloon',
  'teacher', 'mother', 'valentine'
]);

const namespaceOf = (slug: string) => 'Showcase' + slug.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('');

/** True for the rows the boxes borrow; their names and flavour texts come from the `Showcase*` messages. */
export function inShowcase(id: string) { return boxes.some(box => box.id === id); }

export function withShowcase(products: readonly Product[]): Product[] {
  const shown: Product[] = [];
  for (const box of boxes) {
    const row = products.find(p => p.id === box.id);
    if (!row) continue;
    const gallery = Array.from({length: box.photos}, (_, i) => `showcase/${box.slug}-${i + 1}.webp`);
    shown.push({
      ...row, slug: box.slug, slugEn: box.slug, kind: 'standard', occasion: null, size: null, image: gallery[0], gallery,
      galleryAspectRatio: '1 / 1', galleryFit: 'backdrop',
      details: {namespace: namespaceOf(box.slug), specs: [], flavors: box.flavors,
        flavorImages: Object.fromEntries(box.flavors.map(flavor => [flavor, `showcase/flavors/${box.slug}-${flavor}.webp`]))}
    });
  }
  const boxIds = new Set(boxes.map(box => box.id));
  return [...shown, ...products.filter(p => !boxIds.has(p.id) && !hidden.has(p.id))];
}
