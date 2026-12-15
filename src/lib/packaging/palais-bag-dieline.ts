import {PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The Votre Palais carrier bag, measured from TRESOR-02-VOTRE-PALAIS-CANTA-LOGO-ORANI-DUZELTILMIS.pdf (red: cuts,
 * green: creases). Units are PDF points with y pointing up; free of any rendering library.
 *
 * The bag is glued from two identical printed pieces, front and back. Each piece is, left to right: a glue flap, the
 * face, and a gusset with a crease down its middle. The glue flap, printed like the face, folds round over the end of
 * the other piece's gusset and is glued on it: every corner of the bag is a fold, and no cut edge shows there.
 * Along the top runs a band that turns over inside; the battlements are cut through the band's crease, so the bag's
 * top edge stands crenellated like the castle printed on it, and each face has two holes for its rope handle,
 * through the face and the band turned over it. Below the face, flaps fold in to make the bottom.
 * The crease across the faces below the windows and the diagonals at the bottom corners shape the gussets' tuck
 * (`GUSSET_TUCK`).
 */

/** Creases and cut edges across the piece, left to right: glue flap, face, gusset (its middle crease), its end. */
const U = {left: 26.779, glue: 83.499, gusset: 1302.423, mid: 1458.302, right: 1614.19} as const;
/** Up the piece: the bottom flaps' edge, the bag's foot, the crease across the faces, the top band's crease, its edge. */
const V = {edge: 29.127, foot: 241.725, flat: 397.631, fold: 1262.198, top: 1403.93} as const;
/** The battlements: notches cut through the top band's crease, as far below it as above. */
const NOTCH = {low: 1191.336, high: 1333.066} as const;
const NOTCHES: [number, number][] = [
  [160.034, 226.294], [302.834, 369.094], [445.624, 511.884], [588.424, 654.684], [731.214, 797.474],
  [874.014, 940.274], [1016.804, 1083.064], [1159.604, 1225.864], [1378.964, 1420.034], [1496.574, 1537.644]
];
/** The rope holes: across the face, their height on it and on the band turned over it, and their radius. */
const HOLE = {u: [478.754, 907.154], face: 1155.903, band: 1368.493, r: 7.087} as const;

/** The print texture spans the piece's knife outline. */
export const BAG_SHEET = {u: U.left, v: V.edge, width: U.right - U.left, height: V.top - V.edge} as const;
/** Centre of the face's foot: the piece's own origin. */
export const BAG_ORIGIN = {u: (U.glue + U.gusset) / 2, v: V.foot} as const;
/** Outer size, mm. */
export const BAG_MM = {width: (U.gusset - U.glue) * PT_MM, depth: (U.right - U.gusset) * PT_MM, height: (V.fold - V.foot) * PT_MM} as const;
/** The rope holes in the face, mm from its centre across and from its foot up. */
export const BAG_HOLES_MM = {across: HOLE.u.map(u => (u - BAG_ORIGIN.u) * PT_MM), up: (HOLE.face - V.foot) * PT_MM} as const;
/**
 * An open bag's gussets tuck in at their middle crease, by up to this angle at each half, as in a photo of any carrier
 * bag. The knife's other creases make that possible: down at the bottom, the diagonals from each bottom corner up to
 * the gusset's middle crease (half the gusset's width up) let the triangle below them open out to the rectangular
 * bottom; the crease across the faces at that height lets the strip of face below it lean out to meet it. Above the
 * diagonals the gusset stands tucked; the faces above their crease stand upright, a little closer together.
 */
// No deeper: the castle box it carries (408 mm across) must still fit between the two middle creases.
export const GUSSET_TUCK = 10 * Math.PI / 180;
/** Half the gusset's width, and the height of the crease across the faces above the foot, mm (both 55). */
const HALF = (U.mid - U.gusset) * PT_MM, CREASE = (V.flat - V.foot) * PT_MM;
/** Half the bag's depth above the face crease, mm, its gussets tucked in by `tuck`. */
export const tuckedDepth = (tuck: number) => HALF * Math.cos(tuck);
/**
 * Where the tuck moves a point of a standing piece from where the plain folds put it, mm, in the piece's own frame:
 * across it (+x toward the sheet's right) and in from its face (+y into the bag). `u` is the point's place across the
 * sheet, `up` its height above the foot. The face's foot stands where the untucked bag's would; the face above its
 * crease is set back (`tuckedDepth`) by whoever stands the piece.
 */
export function tuckOffset(u: number, up: number, tuck: number): [number, number] {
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
/** Paper. */
export const BAG_PAPER_MM = .3;

export type BagKey = 'top' | 'glue' | 'gusset' | 'gussetMid' | 'bottomSide' | 'bottomFace';

const hinge = (axis: 'u' | 'v', at: number, from: number, to: number): Hinge => ({axis, at, from, to});
const circle = (u: number, v: number): Point[] =>
  Array.from({length: 24}, (_, i) => [u + HOLE.r * Math.cos(-i * Math.PI / 12), v + HOLE.r * Math.sin(-i * Math.PI / 12)] as const);

/** One upright strip between two vertical creases: its wall, the top band above it and the bottom flap below. */
function strip(a: number, b: number) {
  const notches = NOTCHES.filter(([n0, n1]) => n0 > a && n1 < b);
  const wall: Point[] = [[a, V.foot], [b, V.foot], [b, V.fold]];
  for (const [n0, n1] of [...notches].reverse()) wall.push([n1, V.fold], [n1, NOTCH.low], [n0, NOTCH.low], [n0, V.fold]);
  wall.push([a, V.fold]);
  const band: Point[] = [[a, V.fold]];
  for (const [n0, n1] of notches) band.push([n0, V.fold], [n0, NOTCH.high], [n1, NOTCH.high], [n1, V.fold]);
  band.push([b, V.fold], [b, V.top], [a, V.top]);
  const foot: Point[] = [[a, V.edge], [b, V.edge], [b, V.foot], [a, V.foot]];
  const holes = (at: number) => HOLE.u.filter(u => u > a && u < b).map(u => circle(u, at));
  return {wall, band, foot, holes};
}

/**
 * The band turns over onto the inside face (it pivots there, `pivot: 1`). Folded-in flaps lie on one another in
 * layers, below the board when `pivot` is negative, above it when positive: the glue flap over the gusset it is
 * glued to, and at the bottom the gussets' flaps first, then the front's flap, then the back's (`bottomLayer`).
 * The face, the gusset and the glue flap over its end bend at the tuck's creases (`bend`, see `GUSSET_TUCK`).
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
export function bagPiece(bottomLayer: 1 | 2): Panel<BagKey> {
  const side = {key: 'bottomSide' as const, pivot: 0}, bend = 40;
  return upright(U.glue, U.gusset, 'base', undefined, {bend}, {key: 'bottomFace', pivot: -bottomLayer}, [
    upright(U.left, U.glue, 'glue', hinge('u', U.glue, V.foot, V.fold), {pivot: 1, bend}, side),
    upright(U.gusset, U.mid, 'gusset', hinge('u', U.gusset, V.foot, V.fold), {bend}, side, [
      upright(U.mid, U.right, 'gussetMid', hinge('u', U.mid, V.foot, V.fold), {bend}, side)
    ])
  ]);
}

/* ── Timeline: t = 0 both pieces flat, print side up; t = 1 the bag standing, rope handles in, the castle box inside ── */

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
/** How far the gussets' tops lean in: the tuck eases in as they fold round. */
export const bagTuck = (t: number) => span(t, .52, .62) * GUSSET_TUCK;
/** The rope handles, threaded through the holes and knotted inside: lowered in, the front's first. */
export const handleAt = (t: number, piece: 0 | 1) => {
  const start = .7 + piece * .06;
  return {shown: t > start, drop: 1 - span(t, start, start + .09)};
};
/** Last, the Votre Palais castle box, folded and closed with its cake boxes, is lowered in between the handles. */
export const castleAt = (t: number) => ({shown: t > .85, drop: 1 - span(t, .85, .97)});

export type BagStage = 'flatPrint' | 'bagPieces' | 'bagTop' | 'bagGussets' | 'bagBottom' | 'bagHandles' | 'bagCastle' | 'bagReady';
export function bagStage(t: number): BagStage {
  if (t < .005) return 'flatPrint';
  if (t < .32) return 'bagPieces';
  if (t < .44) return 'bagTop';
  if (t < .58) return 'bagGussets';
  if (t < .72) return 'bagBottom';
  if (t < .85) return 'bagHandles';
  if (t < .995) return 'bagCastle';
  return 'bagReady';
}
