import {PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * Trésor's carrier bags, measured from their knives (red: cuts, green: creases). Units are PDF points with y pointing
 * up; free of any rendering library.
 *
 * Each bag is glued from two identical printed pieces, front and back. Each piece is, left to right: a glue flap, the
 * face, and a gusset with a crease down its middle. The glue flap, printed like the face, folds round over the end of
 * the other piece's gusset and is glued on it: every corner of the bag is a fold, and no cut edge shows there.
 * Along the top runs a band that turns over inside, and each face has two holes for its rope handle, through the
 * face and the band turned over it. Below the face, flaps fold in to make the bottom. The crease across the faces
 * and the diagonals at the bottom corners shape the gussets' tuck (`tuck`).
 */
export type BagKnife = {
  /** Creases and cut edges across the piece, left to right: glue flap, face, gusset (its middle crease), its end. */
  u: {left: number; glue: number; gusset: number; mid: number; right: number};
  /** Up the piece: the bottom flaps' edge, the bag's foot, the crease across the faces, the top band's crease, its edge. */
  v: {edge: number; foot: number; flat: number; fold: number; top: number};
  /** Battlements, if any: notches cut through the top band's crease, from `low` to `high`, across `at`. */
  notches?: {low: number; high: number; at: [number, number][]};
  /** The rope holes: across the face, their height on it and on the band turned over it, and their radius. */
  hole: {u: readonly number[]; face: number; band: number; r: number};
  /**
   * An open bag's gussets tuck in at their middle crease, by up to this angle at each half, as in a photo of any
   * carrier bag. The knife's other creases make that possible: down at the bottom, the diagonals from each bottom
   * corner up to the gusset's middle crease (half the gusset's width up) let the triangle below them open out to the
   * rectangular bottom; the crease across the faces at that height lets the strip of face below it lean out to meet
   * it. Above the diagonals the gusset stands tucked; the faces above their crease stand upright, a little closer.
   */
  tuck: number;
  /**
   * Where the print was drawn for a knife changed since (points of the knife to points of the print), and the print's
   * knife outline; by default the knife's own.
   */
  print?: {at(u: number, v: number, within?: Point): [number, number]; sheet: {u: number; v: number; width: number; height: number}};
};

/** The Votre Palais bag: TRESOR-02-VOTRE-PALAIS-CANTA-LOGO-ORANI-DUZELTILMIS.pdf. Its top is cut crenellated. */
export const PALAIS_BAG: BagKnife = {
  u: {left: 26.779, glue: 83.499, gusset: 1302.423, mid: 1458.302, right: 1614.19},
  v: {edge: 29.127, foot: 241.725, flat: 397.631, fold: 1262.198, top: 1403.93},
  notches: {low: 1191.336, high: 1333.066, at: [
    [160.034, 226.294], [302.834, 369.094], [445.624, 511.884], [588.424, 654.684], [731.214, 797.474],
    [874.014, 940.274], [1016.804, 1083.064], [1159.604, 1225.864], [1378.964, 1420.034], [1496.574, 1537.644]
  ]},
  hole: {u: [478.754, 907.154], face: 1155.903, band: 1368.493, r: 7.087},
  // No deeper: the castle box it carries (408 mm across) must still fit between the two middle creases.
  tuck: 10 * Math.PI / 180
};
/**
 * The bag shared by Kaleido, Fiesta and Dolce: TRESOR-03-ORTAK-CANTA-ROZETLER-ESIT-DAIRE.pdf (its page's right
 * half, the print's two panels again unclipped, is not part of the piece), a plain top. Its knife is 380 × 300 deep
 * × 380 mm high, but the bag is to be 380 × 380 × 300: the pizza boxes it carries (35 × 35 cm, 6 high) lie flat,
 * stacked. So here its gussets are widened from 150 mm a half to 190 and it is 80 mm lower; the crease across the
 * faces, the bottom flaps, the band and the rope holes follow. Until the print is redrawn, the gussets' print, drawn
 * for 150, is stretched across them, and the faces show the print's upper 300 mm (the castle and the logo whole),
 * the 80 mm along their foot cut away. The glue flap, plain on the print, is drawn with the gusset end it covers.
 */
const SHARED_PRINT = {u: {gusset: 1167.362, right: 2016.339}, v: {edge: 25.373, foot: 478.917, fold: 1556.082, top: 1669.468}} as const;
const SHARED_HALF = 190 / PT_MM, SHARED_FOOT = SHARED_PRINT.v.foot, SHARED_FOLD = SHARED_FOOT + 300 / PT_MM;
/** How far up the print the faces' view is moved: their foot shows the print 80 mm above its own. */
const SHARED_LIFT = SHARED_PRINT.v.fold - SHARED_FOLD;
export const SHARED_BAG: BagKnife = {
  u: {left: 33.504, glue: 90.197, gusset: 1167.362, mid: 1167.362 + SHARED_HALF, right: 1167.362 + 2 * SHARED_HALF - 1.417},
  // The bottom flaps reach 10 mm past the middle, as on the knife; the band is the knife's 40 mm.
  v: {
    edge: SHARED_FOOT - SHARED_HALF - 10 / PT_MM, foot: SHARED_FOOT, flat: SHARED_FOOT + SHARED_HALF,
    fold: SHARED_FOLD, top: SHARED_FOLD + SHARED_PRINT.v.top - SHARED_PRINT.v.fold
  },
  // As far below and above the band's crease as on the knife.
  hole: {u: [416.181, 841.378], face: 1499.389 - SHARED_LIFT, band: 1612.775 - SHARED_LIFT, r: 7.342},
  // No deeper: the boxes it carries (the Kaleido die's 359.5 mm across) must still fit between the gussets' creases.
  tuck: 2.5 * Math.PI / 180,
  print: {
    at(u, v, within) {
      const k = (SHARED_PRINT.u.right - SHARED_PRINT.u.gusset) / (2 * SHARED_HALF - 1.417);
      // On the walls and the band, the print as high again as the faces were lowered; the bottom flaps plain.
      const pv = (within ? within[1] > SHARED_FOOT : v > SHARED_FOOT) ? v + SHARED_LIFT : Math.max(SHARED_PRINT.v.edge, v);
      // The glue flap, folded over the other piece's gusset end, carries that end's print (its own is plain), so
      // the gusset's drawing runs on unbroken to the corner.
      const knife = SHARED_BAG.u, at = u < knife.glue ? knife.right - (knife.glue - u) : u;
      return [at <= SHARED_PRINT.u.gusset ? at : SHARED_PRINT.u.gusset + (at - SHARED_PRINT.u.gusset) * k, pv];
    },
    sheet: {u: 33.504, v: SHARED_PRINT.v.edge, width: 2016.339 - 33.504, height: SHARED_PRINT.v.top - SHARED_PRINT.v.edge}
  }
};

/** Paper. */
export const BAG_PAPER_MM = .3;

export type BagKey = 'top' | 'glue' | 'gusset' | 'gussetMid' | 'bottomSide' | 'bottomFace';

const hinge = (axis: 'u' | 'v', at: number, from: number, to: number): Hinge => ({axis, at, from, to});

/** A bag's measures and its pieces, from its knife. */
export function bagOf(knife: BagKnife) {
  const {u: U, v: V, hole: HOLE} = knife;
  /** The print texture spans the piece's knife outline. */
  const sheet = {u: U.left, v: V.edge, width: U.right - U.left, height: V.top - V.edge} as const;
  /** Centre of the face's foot: the piece's own origin. */
  const origin = {u: (U.glue + U.gusset) / 2, v: V.foot} as const;
  /** Outer size, mm. */
  const mm = {width: (U.gusset - U.glue) * PT_MM, depth: (U.right - U.gusset) * PT_MM, height: (V.fold - V.foot) * PT_MM} as const;
  /** The rope holes in the face, mm from its centre across and from its foot up. */
  const holesMm = {across: HOLE.u.map(u => (u - origin.u) * PT_MM), up: (HOLE.face - V.foot) * PT_MM} as const;
  /** Half the gusset's width, and the height of the crease across the faces above the foot, mm (the same). */
  const HALF = (U.mid - U.gusset) * PT_MM, CREASE = (V.flat - V.foot) * PT_MM;
  /** Half the bag's depth above the face crease, mm, its gussets tucked in by `tuck`. */
  const tuckedDepth = (tuck: number) => HALF * Math.cos(tuck);
  /**
   * Where the tuck moves a point of a standing piece from where the plain folds put it, mm, in the piece's own frame:
   * across it (+x toward the sheet's right) and in from its face (+y into the bag). `u` is the point's place across
   * the sheet, `up` its height above the foot. The face's foot stands where the untucked bag's would; the face above
   * its crease is set back (`tuckedDepth`) by whoever stands the piece.
   */
  function tuckOffset(u: number, up: number, tuck: number): [number, number] {
    const h = Math.max(0, up), sin = Math.sin(tuck), cos = Math.cos(tuck), out = HALF * (1 - cos);
    // The face's strip below its crease leans out, its foot as far out as the face above is set back.
    const face = -Math.max(0, CREASE - h) / CREASE * out;
    /** A point of a gusset half (or the glue flap over one) `w` mm from the face edge it starts at. */
    const side = (w: number): [number, number] => {
      const along = face + w * cos;
      // Above the diagonal: tucked in, turned about the face edge. Below it: the triangle easing to the flat foot.
      if (h >= w) return [w * sin, along];
      const k = h / w;
      return [h * sin, (1 - k) * (w - out) + k * along];
    };
    if (u <= U.glue) { const w = (U.glue - u) * PT_MM, [s, y] = side(w); return [s, y - w]; }
    if (u <= U.gusset) return [0, face];
    if (u <= U.mid) { const w = (u - U.gusset) * PT_MM, [s, y] = side(w); return [-s, y - w]; }
    // The far half mirrors the near one about the bag's middle, from the other face.
    const w = HALF - (u - U.mid) * PT_MM, [s, y] = side(w);
    return [-s, 2 * HALF * cos - y - (2 * HALF - w)];
  }

  const circle = (u: number, v: number): Point[] =>
    Array.from({length: 24}, (_, i) => [u + HOLE.r * Math.cos(-i * Math.PI / 12), v + HOLE.r * Math.sin(-i * Math.PI / 12)] as const);

  /** One upright strip between two vertical creases: its wall, the top band above it and the bottom flap below. */
  function strip(a: number, b: number) {
    const N = knife.notches, notches = N ? N.at.filter(([n0, n1]) => n0 > a && n1 < b) : [];
    const wall: Point[] = [[a, V.foot], [b, V.foot], [b, V.fold]];
    for (const [n0, n1] of [...notches].reverse()) wall.push([n1, V.fold], [n1, N!.low], [n0, N!.low], [n0, V.fold]);
    wall.push([a, V.fold]);
    const band: Point[] = [[a, V.fold]];
    for (const [n0, n1] of notches) band.push([n0, V.fold], [n0, N!.high], [n1, N!.high], [n1, V.fold]);
    band.push([b, V.fold], [b, V.top], [a, V.top]);
    const foot: Point[] = [[a, V.edge], [b, V.edge], [b, V.foot], [a, V.foot]];
    const holes = (at: number) => HOLE.u.filter(u => u > a && u < b).map(u => circle(u, at));
    return {wall, band, foot, holes};
  }

  /**
   * The band turns over onto the inside face (it pivots there, `pivot: 1`). Folded-in flaps lie on one another in
   * layers, below the board when `pivot` is negative, above it when positive: the glue flap over the gusset it is
   * glued to, and at the bottom the gussets' flaps first, then the front's flap, then the back's (`bottomLayer`).
   * The face, the gusset and the glue flap over its end bend at the tuck's creases (`bend`).
   */
  function upright(a: number, b: number, key: BagKey | 'base', h: Hinge | undefined, extra: Partial<Panel<BagKey>>, bottom: {key: BagKey; pivot: number}, children: Panel<BagKey>[] = []): Panel<BagKey> {
    const s = strip(a, b);
    return {
      key, poly: s.wall, hinge: h, holes: s.holes(HOLE.face), ...extra,
      children: [
        {key: 'top', poly: s.band, holes: s.holes(HOLE.band), hinge: hinge('v', V.fold, a, b), pivot: 1, bend: extra.bend},
        {key: bottom.key, poly: s.foot, hinge: hinge('v', V.foot, a, b), pivot: bottom.pivot},
        ...children
      ]
    };
  }

  /** A piece of the bag: `bottomLayer` 1 for the front, 2 for the back, whose bottom flap closes over the front's. */
  function piece(bottomLayer: 1 | 2): Panel<BagKey> {
    const side = {key: 'bottomSide' as const, pivot: 0}, bend = 40;
    return upright(U.glue, U.gusset, 'base', undefined, {bend}, {key: 'bottomFace', pivot: -bottomLayer}, [
      upright(U.left, U.glue, 'glue', hinge('u', U.glue, V.foot, V.fold), {pivot: 1, bend}, side),
      upright(U.gusset, U.mid, 'gusset', hinge('u', U.gusset, V.foot, V.fold), {bend}, side, [
        upright(U.mid, U.right, 'gussetMid', hinge('u', U.mid, V.foot, V.fold), {bend}, side)
      ])
    ]);
  }

  /** Where a point of the knife lies in the print texture, as uv. */
  const print = knife.print ?? {at: (u: number, v: number): [number, number] => [u, v], sheet};
  const uv = (u: number, v: number, within?: Point): [number, number] => {
    const [pu, pv] = print.at(u, v, within);
    return [(pu - print.sheet.u) / print.sheet.width, (pv - print.sheet.v) / print.sheet.height];
  };
  return {knife, sheet, origin, mm, holesMm, tuck: knife.tuck, tuckedDepth, tuckOffset, piece, uv};
}
export type Bag = ReturnType<typeof bagOf>;

/** Outer size of the Votre Palais bag, mm. */
export const BAG_MM = bagOf(PALAIS_BAG).mm;
/** Outer size of the shared bag, mm. */
export const SHARED_BAG_MM = bagOf(SHARED_BAG).mm;

/* ── Timeline: t = 0 both pieces flat, print side up; t = 1 the bag standing, rope handles in, the box it carries inside ── */

const RIGHT = Math.PI / 2;
/** Each piece stands up into its place, the front first. */
export const bagPieceAt = (t: number, piece: 0 | 1) => piece === 0 ? span(t, .06, .26) : span(t, .12, .32);
export function bagAngles(t: number): Record<BagKey, number> {
  return {
    top: span(t, .32, .44) * 2 * RIGHT,
    // Square at the foot; the tuck above it bends in on top of these (`bagTuck`).
    glue: span(t, .44, .54) * RIGHT,
    gusset: span(t, .46, .58) * RIGHT,
    gussetMid: 0,
    bottomSide: span(t, .58, .65) * RIGHT,
    bottomFace: span(t, .63, .72) * RIGHT
  };
}
/** How far into its tuck (0 to 1) the gussets have eased as they fold round. */
export const bagTuck = (t: number) => span(t, .52, .62);
/** The rope handles, threaded through the holes and knotted inside: lowered in, the front's first. */
export const handleAt = (t: number, piece: 0 | 1) => {
  const start = .7 + piece * .06;
  return {shown: t > start, drop: 1 - span(t, start, start + .09)};
};
/** Last, the box the bag carries (if it carries one), folded and closed, is lowered in between the handles. */
export const carriedAt = (t: number) => ({shown: t > .85, drop: 1 - span(t, .85, .97)});

export type BagStage = 'flatPrint' | 'bagPieces' | 'bagTop' | 'bagGussets' | 'bagBottom' | 'bagHandles' | 'bagCastle' | 'bagBoxes' | 'bagReady';
/** `carries`: what the bag carries, the Votre Palais castle box or the Kaleido-die boxes, if anything. */
export function bagStage(t: number, carries?: 'castle' | 'boxes'): BagStage {
  if (t < .005) return 'flatPrint';
  if (t < .32) return 'bagPieces';
  if (t < .44) return 'bagTop';
  if (t < .58) return 'bagGussets';
  if (t < .72) return 'bagBottom';
  if (t < .85) return 'bagHandles';
  if (t < .995 && carries) return carries === 'castle' ? 'bagCastle' : 'bagBoxes';
  return 'bagReady';
}
