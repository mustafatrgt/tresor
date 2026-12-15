import {BOX_MM as KALEIDO_MM} from './kaleido-dieline';

/**
 * The packaging the panel shows as 3D mockups, one entry per product's box. A new box gets an entry here, its print
 * files (outside, inside, and any separator and portion cups, as JPEG) in `private/ambalaj/`, and its name under `Packaging.items` in the messages.
 * `model` names the folding geometry the viewer builds; each dieline has its own.
 */
/** The print files: outside, inside, the separator standing inside the box, the cups set in its openings. */
export type PackagingSide = 'dis' | 'ic' | 'ayirici' | 'porsiyon';
export type Packaging = {
  slug: 'kaleido';
  model: 'kaleido';
  /** Outer size, mm. */
  size: {width: number; depth: number; height: number};
  /** Print files in `private/ambalaj/`, by side; a box without a separator or cups has none for them. */
  prints: Record<'dis' | 'ic', string> & {ayirici?: string; porsiyon?: string};
};
export type PackagingSlug = Packaging['slug'];

export const PACKAGING: readonly Packaging[] = [
  {slug: 'kaleido', model: 'kaleido', size: KALEIDO_MM, prints: {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg', ayirici: 'kaleido-ayirici.jpg', porsiyon: 'kaleido-porsiyon.jpg'}}
];

export const packagingBySlug = (slug: string) => PACKAGING.find(p => p.slug === slug);
export const isPackagingSide = (side: string): side is PackagingSide => side === 'dis' || side === 'ic' || side === 'ayirici' || side === 'porsiyon';
