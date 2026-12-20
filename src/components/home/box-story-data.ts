import {flavorName} from '@/lib/commerce/product-flavors';
import {productImageUrl, type Product} from '@/lib/catalog';

/** "Kutunun hikâyesi" bölümündeki güncel kutular; modeller public/models/kutular altında. */
export const STORY_BOXES = ['dolce', 'kaleido', 'fiesta', 'votre-palais'] as const;
export type StoryBox = typeof STORY_BOXES[number];
export type StoryFlavour = {name: string; image: string};

/** Her kutunun mağazadaki ürünü: lezzetleri ve fotoğrafları panelde bu üründe düzenlenir. */
const BOX_PRODUCT: Record<StoryBox, string> = {dolce: 'tiramisu', kaleido: 'baseCheesecake', fiesta: 'anadolu', 'votre-palais': 'sanSebastianMagnum'};

/** Veritabanı yokken (yerel geliştirme) kullanılan, ilk kurulumdaki lezzetler. */
const SEEDED: Record<StoryBox, readonly string[]> = {
  dolce: ['darkChocolate', 'tiramisu', 'pistachio', 'saltedCaramel', 'strawberry', 'forestFruits'],
  kaleido: ['strawberry', 'mango', 'pistachio', 'blueberry', 'lemon', 'saltedCaramel', 'vanilla', 'darkChocolate'],
  fiesta: ['lemon', 'darkChocolate', 'crumble', 'strawberry', 'pistachio', 'caramelHazelnut', 'raspberry', 'tiramisu'],
  'votre-palais': ['strawberryCream', 'tiramisu', 'blueberry', 'pistachio', 'darkChocolate']
};

/** Her kutunun lezzetleri (ad ve fotoğraf): yayındaki üründen, yoksa ilk kurulumdakiler. */
export function storyFlavours(products: readonly Product[], locale: string, seededName: (key: string) => string): Record<StoryBox, StoryFlavour[]> {
  return Object.fromEntries(STORY_BOXES.map(box => {
    const live = products.find(p => p.id === BOX_PRODUCT[box])?.flavors?.filter(f => f.image) ?? [];
    const flavours = live.length
      ? live.map(f => ({name: flavorName(f, locale), image: productImageUrl(f.image!)}))
      : SEEDED[box].map(key => ({name: seededName(key), image: `/images/showcase/flavors/${box}-${key}.webp`}));
    return [box, flavours];
  })) as Record<StoryBox, StoryFlavour[]>;
}
