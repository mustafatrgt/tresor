import {BOX_MM as KALEIDO_MM} from './kaleido-dieline';
import {PALAIS_MM} from './palais-dieline';
import {BAG_MM, SHARED_BAG_MM} from './bag-dieline';
import type {KaleidoInsert} from './kaleido-inserts';

/**
 * The packaging the panel shows as 3D mockups, one entry per product's box. A new box gets an entry here, its print
 * files (outside, and any inside, separator, cup, cover or cake box prints, as JPEG) in `private/ambalaj/`, and its name
 * under `Packaging.items` in the messages.
 * `model` names the folding geometry the viewer builds; each dieline has its own. Fiesta and Dolce are cut on the
 * Kaleido die; what stands inside differs (`insert`): Dolce's separator has six openings for squarer cups, Fiesta's
 * eight slices for slice-shaped cups. Votre Palais is a castle of rigid
 * board with a cover glued over its message facade and cake boxes in its tops; it is carried in its own paper bag
 * (`votre-palais-canta`), glued from two printed pieces, with rope handles. Kaleido, Fiesta and Dolce share one
 * bag (`ortak-canta`), built the same way.
 */
/**
 * The print files: outside, inside, the separator standing inside the box, the cups set in its openings, the cover
 * glued over a message, the cake boxes set in the tops.
 */
const SIDES = ['dis', 'ic', 'ayirici', 'porsiyon', 'kapak', 'kutu'] as const;
export type PackagingSide = typeof SIDES[number];
export type PackagingSlug = 'kaleido' | 'fiesta' | 'dolce' | 'votre-palais' | 'votre-palais-canta' | 'ortak-canta';
export type Packaging = {
  slug: PackagingSlug;
  model: 'kaleido' | 'palais' | 'palaisBag' | 'sharedBag';
  /** E-flute (corrugated) or rigid (thick grey) board, or paper (a carrier bag). */
  board: 'eFlute' | 'rigid' | 'paper';
  /** Kaleido-die boxes: the separator's openings and the cups in them (Kaleido's when not given). */
  insert?: KaleidoInsert;
  /** A bag: the packaging it carries, shown inside it. */
  carries?: PackagingSlug[];
  /** Outer size, mm. */
  size: {width: number; depth: number; height: number};
  /** Print files in `private/ambalaj/`, by side; a box has only the sides it is printed on and the parts it comes with. */
  prints: {dis: string} & Partial<Record<Exclude<PackagingSide, 'dis'>, string>>;
};

export const PACKAGING: readonly Packaging[] = [
  {slug: 'kaleido', model: 'kaleido', board: 'eFlute', size: KALEIDO_MM, prints: {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg', ayirici: 'kaleido-ayirici.jpg', porsiyon: 'kaleido-porsiyon.jpg'}},
  {slug: 'fiesta', model: 'kaleido', board: 'eFlute', insert: 'fiesta', size: KALEIDO_MM, prints: {dis: 'fiesta-dis.jpg', ic: 'fiesta-ic.jpg', ayirici: 'fiesta-ayirici.jpg', porsiyon: 'fiesta-porsiyon.jpg'}},
  {slug: 'dolce', model: 'kaleido', board: 'eFlute', insert: 'dolce', size: KALEIDO_MM, prints: {dis: 'dolce-dis.jpg', ic: 'dolce-ic.jpg', ayirici: 'dolce-ayirici.jpg', porsiyon: 'dolce-porsiyon.jpg'}},
  {slug: 'votre-palais', model: 'palais', board: 'rigid', size: PALAIS_MM, prints: {dis: 'palais-dis.jpg', kapak: 'palais-kapak.jpg', kutu: 'palais-kutu.jpg'}},
  {slug: 'votre-palais-canta', model: 'palaisBag', board: 'paper', carries: ['votre-palais'], size: BAG_MM, prints: {dis: 'palais-canta-dis.jpg'}},
  {slug: 'ortak-canta', model: 'sharedBag', board: 'paper', carries: ['kaleido', 'fiesta', 'dolce'], size: SHARED_BAG_MM, prints: {dis: 'ortak-canta-dis.jpg'}}
];

export const packagingBySlug = (slug: string) => PACKAGING.find(p => p.slug === slug);
export const isPackagingSide = (side: string): side is PackagingSide => (SIDES as readonly string[]).includes(side);
