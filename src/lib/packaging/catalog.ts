import {BOX_MM as KALEIDO_MM} from './kaleido-dieline';
import {PALAIS_MM} from './palais-dieline';
import type {KaleidoInsert} from './kaleido-inserts';

/**
 * The packaging the panel shows as 3D mockups, one entry per product's box. A new box gets an entry here, its print
 * files (outside, and any inside, separator, cup, cover or cake box prints, as JPEG) in `private/ambalaj/`, and its name
 * under `Packaging.items` in the messages.
 * `model` names the folding geometry the viewer builds; each dieline has its own. Fiesta is cut on the Kaleido die
 * (its file draws it turned a quarter round; its print file is turned to match), and so is Dolce, whose separator
 * has six openings and whose cups are squarer (`insert`). Votre Palais is a castle of rigid
 * board with a cover glued over its message facade and cake boxes in its tops.
 */
/**
 * The print files: outside, inside, the separator standing inside the box, the cups set in its openings, the cover
 * glued over a message, the cake boxes set in the tops.
 */
const SIDES = ['dis', 'ic', 'ayirici', 'porsiyon', 'kapak', 'kutu'] as const;
export type PackagingSide = typeof SIDES[number];
export type Packaging = {
  slug: 'kaleido' | 'fiesta' | 'dolce' | 'votre-palais';
  model: 'kaleido' | 'palais';
  /** E-flute (corrugated) or rigid (thick grey) board. */
  board: 'eFlute' | 'rigid';
  /** Kaleido-die boxes: the separator's openings and the cups in them (Kaleido's when not given). */
  insert?: KaleidoInsert;
  /** Outer size, mm. */
  size: {width: number; depth: number; height: number};
  /** Print files in `private/ambalaj/`, by side; a box has only the sides it is printed on and the parts it comes with. */
  prints: {dis: string} & Partial<Record<Exclude<PackagingSide, 'dis'>, string>>;
};
export type PackagingSlug = Packaging['slug'];

export const PACKAGING: readonly Packaging[] = [
  {slug: 'kaleido', model: 'kaleido', board: 'eFlute', size: KALEIDO_MM, prints: {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg', ayirici: 'kaleido-ayirici.jpg', porsiyon: 'kaleido-porsiyon.jpg'}},
  {slug: 'fiesta', model: 'kaleido', board: 'eFlute', size: KALEIDO_MM, prints: {dis: 'fiesta-dis.jpg', ic: 'fiesta-ic.jpg'}},
  {slug: 'dolce', model: 'kaleido', board: 'eFlute', insert: 'dolce', size: KALEIDO_MM, prints: {dis: 'dolce-dis.jpg', ic: 'dolce-ic.jpg', ayirici: 'dolce-ayirici.jpg', porsiyon: 'dolce-porsiyon.jpg'}},
  {slug: 'votre-palais', model: 'palais', board: 'rigid', size: PALAIS_MM, prints: {dis: 'palais-dis.jpg', kapak: 'palais-kapak.jpg', kutu: 'palais-kutu.jpg'}}
];

export const packagingBySlug = (slug: string) => PACKAGING.find(p => p.slug === slug);
export const isPackagingSide = (side: string): side is PackagingSide => (SIDES as readonly string[]).includes(side);
