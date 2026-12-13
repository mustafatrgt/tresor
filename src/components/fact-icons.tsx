import type {Allergen} from '@/lib/commerce/product-facts';

/** Line icons for product facts, shared by the panel and the shop (24 × 24, drawn with the current text colour). */
const paths: Record<Allergen | 'weight' | 'boxWeight' | 'pieces' | 'size' | 'storage', string> = {
  weight: 'M6.5 9h11l2 11h-15zM9.5 9a2.5 2.5 0 1 1 5 0M12 13v3',
  boxWeight: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8M8 6l8 4',
  pieces: 'M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12zM12 12 6 18M15 3.9A8.5 8.5 0 0 1 20.1 9H15z',
  size: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2',
  storage: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5',
  gluten: 'M12 21V5M12 10c-2.5 0-4-1.5-4-3.5 2.5 0 4 1.5 4 3.5zM12 10c2.5 0 4-1.5 4-3.5-2.5 0-4 1.5-4 3.5zM12 15c-2.5 0-4-1.5-4-3.5 2.5 0 4 1.5 4 3.5zM12 15c2.5 0 4-1.5 4-3.5-2.5 0-4 1.5-4 3.5zM12 5c-.8-1-.8-2 0-3 .8 1 .8 2 0 3z',
  crustaceans: 'M17 5c-6-1.5-11 2.5-11 8 0 3 2 5 5 5h2M13 18l2 3M13 18l3.5-.5M17 5c1.5 1 1.5 3.5 0 4.5h-4M9.5 8.5v6M13 8v6.5M17 5l3-2',
  eggs: 'M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z',
  fish: 'M3 12c3-4.5 8-5.5 12-3l4-3v12l-4-3c-4 2.5-9 1.5-12-3zM8 11.5h.01',
  peanuts: 'M15 9.6A4 4 0 1 0 9 9.6 4.6 4.6 0 1 0 15 9.6zM10.5 7h.01M13.5 16h.01',
  soy: 'M5 19c-1-7 4-14 14-14 1 7-4 14-14 14zM9 15h.01M12 12h.01M15 9h.01',
  milk: 'M9 3h6M9.5 3v3L7 9.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V9.5L14.5 6V3M7 13h10',
  nuts: 'M5 10c0-3 3-5 7-5s7 2 7 5zM6 10c0 5 3 10 6 10s6-5 6-10M12 5V3',
  celery: 'M12 21V10M9 21l1.2-11M15 21l-1.2-11M10.2 10C8 7.5 7.5 5 9 3c1.6 1.2 1.8 4 1.2 7M13.8 10c2.2-2.5 2.7-5 1.2-7-1.6 1.2-1.8 4-1.2 7',
  mustard: 'M10 3h4v3l2 2v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V8l2-2zM8 12h8M8 16h8',
  sesame: 'M8 4c1.6 2 1.6 4.2 0 5.5C6.4 8.2 6.4 6 8 4zM16 6c1.6 2 1.6 4.2 0 5.5-1.6-1.3-1.6-3.5 0-5.5zM11 13c1.6 2 1.6 4.2 0 5.5-1.6-1.3-1.6-3.5 0-5.5z',
  sulphites: 'M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0zM12 11.5V20M8.5 21h7',
  lupin: 'M12 21V4M12 7.5 9.5 5.5M12 7.5l2.5-2M12 11.5 9 9M12 11.5l3-2.5M12 15.5l-3.5-3M12 15.5l3.5-3',
  molluscs: 'M4 11a8 8 0 0 1 16 0l-2.5 6h-11zM12 3.5V17M8 4.5 9.5 17M16 4.5 14.5 17M10 17v3h4v-3'
};

export type FactIconName = keyof typeof paths;

export function FactIcon({name, className}: {name: FactIconName; className?: string}) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" className={className}
    fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}
