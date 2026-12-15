import {BOX_MM as KALEIDO_MM} from './kaleido-dieline';

/**
 * The packaging the panel shows as 3D mockups, one entry per product's box. A new box gets an entry here, its print
 * files (outside, inside and any separator, as JPEG) in `private/ambalaj/`, and its name under `Packaging.items` in the messages.
 * `model` names the folding geometry the viewer builds; each dieline has its own.
 */
/** The print files: outside, inside, and the separator laid inside the box. */
export type PackagingSide = 'dis' | 'ic' | 'ayirici';
export type Packaging = {
  slug: 'kaleido';
  model: 'kaleido';
  /** Outer size, mm. */
  size: {width: number; depth: number; height: number};
  /** Print files in `private/ambalaj/`, by side; a box without a separator has none for it. */
  prints: Record<'dis' | 'ic', string> & {ayirici?: string};
};
export type PackagingSlug = Packaging['slug'];

export const PACKAGING: readonly Packaging[] = [
  {slug: 'kaleido', model: 'kaleido', size: KALEIDO_MM, prints: {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg', ayirici: 'kaleido-ayirici.jpg'}}
];

export const packagingBySlug = (slug: string) => PACKAGING.find(p => p.slug === slug);
export const isPackagingSide = (side: string): side is PackagingSide => side === 'dis' || side === 'ic' || side === 'ayirici';
