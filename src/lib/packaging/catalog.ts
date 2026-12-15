import {BOX_MM as KALEIDO_MM} from './kaleido-dieline';

/**
 * The packaging the panel shows as 3D mockups, one entry per product's box. A new box gets an entry here, its print
 * files (outside and inside, as JPEG) in `private/ambalaj/`, and its name under `Packaging.items` in the messages.
 * `model` names the folding geometry the viewer builds; each dieline has its own.
 */
export type PackagingSide = 'dis' | 'ic';
export type Packaging = {
  slug: 'kaleido';
  model: 'kaleido';
  /** Outer size, mm. */
  size: {width: number; depth: number; height: number};
  /** Print files in `private/ambalaj/`, by side. */
  prints: Record<PackagingSide, string>;
};
export type PackagingSlug = Packaging['slug'];

export const PACKAGING: readonly Packaging[] = [
  {slug: 'kaleido', model: 'kaleido', size: KALEIDO_MM, prints: {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg'}}
];

export const packagingBySlug = (slug: string) => PACKAGING.find(p => p.slug === slug);
export const isPackagingSide = (side: string): side is PackagingSide => side === 'dis' || side === 'ic';
