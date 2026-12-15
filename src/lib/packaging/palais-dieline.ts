import {PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The Votre Palais castle box: a stepped facade of five bays standing one, two, three, two and one tier high, cut
 * from thick board. Measured from TRESOR-04-VOTRE-PALAIS-KADEMELI-CMYK-BASKI.pdf (its knife lines) and, for the
 * cake boxes that sit in the castle's open tops, VOTRE-PALAIS-KALE-IC-PASTA-KUTUSU-KAIDE-CIZGILERI-DUZELTILMIS.pdf.
 * Units are PDF points with y pointing up; free of any rendering library.
 *
 * One net folds the castle: the floor in the middle, the decorated facade hinged to its front edge (drawn upside
 * down, as on the knife: it stands up the right way round), the message facade to its back edge, and the side walls
 * hinged to the decorated facade's edges, tier by tier. The sheet's own coordinates here put the floor's front left
 * corner at the origin. A cover printed with windows and a trumpet banner is glued over the message facade; its
 * windows open as double doors and its banner tears off along a perforation, uncovering the buyer's photos and message.
 */

/** Bay edges across the facade, from its left. */
export const PALAIS_BAYS = [0, 235.28, 463.47, 693.08, 921.26, 1156.54] as const;
const W = PALAIS_BAYS[5];
/** Height of one tier. */
export const PALAIS_TIER = 232.44;
/** Floor depth, and the side walls' width (a board's thickness short of it). */
const D = 243.2, F = 240.9;
/** How many tiers each bay stands. */
export const PALAIS_COLUMNS = [1, 2, 3, 2, 1] as const;
/** Rigid board. */
export const PALAIS_BOARD_MM = 2;
/** The glued cover: thin printed board. */
export const COVER_BOARD_MM = .5;

/** The print texture spans the whole net. */
export const PALAIS_SHEET = {u: -F, v: -3 * PALAIS_TIER, width: W + 2 * F, height: D + 6 * PALAIS_TIER} as const;
/** Centre of the floor: the scene's origin. */
export const PALAIS_ORIGIN = {u: W / 2, v: D / 2} as const;
/** Outer size, mm. */
export const PALAIS_MM = {width: W * PT_MM, depth: D * PT_MM, height: 3 * PALAIS_TIER * PT_MM} as const;

export type PalaisKey = 'front' | 'back' | 'side1' | 'side2' | 'side3' | 'door' | 'banner';

const rect = (u0: number, v0: number, u1: number, v1: number): Point[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const hinge = (axis: Hinge['axis'], at: number, from: number, to: number): Hinge => ({axis, at, from, to});
const H = PALAIS_TIER, [, B1, B2, B3, B4] = PALAIS_BAYS;

/** The stepped outline, upright, its foot on `v = at`; `dir` −1 hangs it below instead (the decorated facade). */
function steps(at: number, dir: 1 | -1): Point[] {
  const v = (k: number) => at + dir * k * H;
  const poly: Point[] = [[0, v(0)], [W, v(0)], [W, v(1)], [B4, v(1)], [B4, v(2)], [B3, v(2)], [B3, v(3)], [B2, v(3)], [B2, v(2)], [B1, v(2)], [B1, v(1)], [0, v(1)]];
  return poly;
}

/** The side walls of the decorated facade, one pair per tier, folding back along its edges. */
const sideWalls: Panel<PalaisKey>[] = ([[0, W, 'side1'], [B1, B4, 'side2'], [B2, B3, 'side3']] as const).flatMap(([left, right, key], i) => {
  const top = -i * H, bottom = -(i + 1) * H;
  return [
    {key, poly: rect(left - F, bottom, left, top), hinge: hinge('u', left, bottom, top)},
    {key, poly: rect(right, bottom, right + F, top), hinge: hinge('u', right, bottom, top)}
  ];
});

export const PALAIS_DIELINE: Panel<PalaisKey> = {
  key: 'base',
  poly: rect(0, 0, W, D),
  children: [
    {key: 'front', poly: steps(0, -1), hinge: hinge('v', 0, 0, W), children: sideWalls},
    {key: 'back', poly: steps(D, 1), hinge: hinge('v', D, 0, W)}
  ]
};

/* ── The cover glued over the message facade, in the same sheet coordinates ── */

/** The cover's print: its own file, the message facade's size; `v` counts from the facade's foot. */
export const COVER_SHEET = {u: 0, v: D, width: W, height: 3 * H} as const;
/** Arched windows over the four photos (left, width, sill above the facade's foot); arch radius half the width. */
const WINDOWS = [[55.73, 36.6], [950.57, 36.6], [291.26, 264.04], [715.05, 264.04]] as const;
const WINDOW_W = 150.24;
/** The banner over the message, torn off along its perforation. */
const BANNER = {left: 276.3, right: 880.3, bottom: 32, top: 192.8} as const;
const ARC_STEPS = 16;

function arch(left: number, sill: number): Point[] {
  const r = WINDOW_W / 2, cu = left + r, spring = D + sill + r;
  const top = Array.from({length: ARC_STEPS + 1}, (_, i) => {
    const a = Math.PI * i / ARC_STEPS;
    return [cu + r * Math.cos(a), spring + r * Math.sin(a)] as const;
  });
  return [[left, D + sill], [left + WINDOW_W, D + sill], ...top];
}
/** One leaf of a window's double door: the left (hinged on the left jamb) or the right. */
function leaf(left: number, sill: number, side: 'left' | 'right'): Panel<PalaisKey> {
  const r = WINDOW_W / 2, cu = left + r, foot = D + sill, spring = foot + r;
  const quarter = Array.from({length: ARC_STEPS / 2 + 1}, (_, i) => {
    const a = Math.PI / 2 * i / (ARC_STEPS / 2);
    return [cu + (side === 'left' ? -1 : 1) * r * Math.sin(a), spring + r * Math.cos(a)] as const;
  });
  const jamb = side === 'left' ? left : left + WINDOW_W;
  // Foot of the jamb, foot at the middle, up the middle to the crown, round the quarter arch down to the jamb.
  const poly: Point[] = [[jamb, foot], [cu, foot], ...quarter];
  return {key: 'door', poly, hinge: hinge('u', jamb, foot, spring)};
}

export const COVER_DIELINE: Panel<PalaisKey> = {
  key: 'base',
  poly: steps(D, 1),
  holes: [...WINDOWS.map(([left, sill]) => arch(left, sill)), rect(BANNER.left, D + BANNER.bottom, BANNER.right, D + BANNER.top)],
  children: [
    ...WINDOWS.flatMap(([left, sill]) => [leaf(left, sill, 'left'), leaf(left, sill, 'right')]),
    // Torn off from its foot upwards: it peels about its top edge.
    {key: 'banner', poly: rect(BANNER.left, D + BANNER.bottom, BANNER.right, D + BANNER.top), hinge: hinge('v', D + BANNER.top, BANNER.left, BANNER.right)}
  ]
};

/* ── The cake boxes in the castle's open tops ── */

/**
 * The inner box's print (the base and its four walls, printed outside) as cut out for the texture, in points on its
 * 1260 × 1278 pt sheet, y up; the walls fold up away from the print and stand 80 mm.
 */
export const CAKE_BOX_SHEET = {u: 294, v: 294, width: 672, height: 689.5} as const;
export const CAKE_BOX = {
  base: {u0: 523.05, u1: 737.07, v0: 521.73, v1: 755.59},
  /** How far each wall reaches from the base, to its fold over the rim. */
  wall: 226.77
} as const;
export const CAKE_BOX_MM = {
  width: (CAKE_BOX.base.u1 - CAKE_BOX.base.u0) * PT_MM,
  depth: (CAKE_BOX.base.v1 - CAKE_BOX.base.v0) * PT_MM,
  height: CAKE_BOX.wall * PT_MM
} as const;

/* ── Folding timeline: t = 0 is the flat net print side up, t = 1 the castle with its cake boxes in ── */

const RIGHT = Math.PI / 2;
export function palaisAngles(t: number): Record<Exclude<PalaisKey, 'door' | 'banner'>, number> {
  return {
    front: span(t, .14, .28) * RIGHT,
    side1: span(t, .28, .38) * RIGHT,
    side2: span(t, .31, .41) * RIGHT,
    side3: span(t, .34, .44) * RIGHT,
    back: span(t, .44, .58) * RIGHT
  };
}
/** The cover comes in from behind and settles on the message facade: 0 far off, 1 glued. */
export const coverAt = (t: number) => ({shown: t > .58, settle: span(t, .58, .66)});
/**
 * The castle is hollow: a cake in a bay higher than one tier would drop to the floor. Each such bay gets a support
 * stand, a board column (laminated with the print's bordo) from the floor up to just under the cake box, set in
 * before the cakes; the one-tier bays' cake boxes stand on the floor itself.
 */
export const SUPPORTED_BAYS = [1, 2, 3] as const;
const SUPPORT_ORDER = [2, 1, 3];
export const SUPPORTS_IN = {start: .66, gap: .02, fall: .055} as const;
export function supportAt(t: number, bay: number) {
  const start = SUPPORTS_IN.start + SUPPORT_ORDER.indexOf(bay) * SUPPORTS_IN.gap;
  return {shown: t > start, drop: 1 - span(t, start, start + SUPPORTS_IN.fall)};
}
/** The cake boxes are lowered into the tops one by one: the tower first, then outwards. */
const CAKE_ORDER = [2, 1, 3, 0, 4];
export const CAKE_BOXES_IN = {start: .76, gap: .04, fall: .07} as const;
export function cakeBoxAt(t: number, bay: number) {
  const start = CAKE_BOXES_IN.start + CAKE_ORDER.indexOf(bay) * CAKE_BOXES_IN.gap;
  return {shown: t > start, drop: 1 - span(t, start, start + CAKE_BOXES_IN.fall)};
}
/** Opening the cover (0 sealed, 1 open): the doors swing out one window after another, the banner peels away. */
export function revealAt(k: number) {
  return {
    door: (i: number) => -112 * Math.PI / 180 * span(k, .08 * i, .08 * i + .45),
    banner: -150 * Math.PI / 180 * span(k, .3, .8),
    /** Once peeled, the banner falls away and is gone. */
    bannerGone: span(k, .72, 1)
  };
}

export type PalaisStage = 'flatPrint' | 'flipping' | 'flatInside' | 'front' | 'walls' | 'backFacade' | 'cover' | 'supports' | 'cakeBoxes' | 'closed';
export function palaisStage(t: number): PalaisStage {
  if (t < .005) return 'flatPrint';
  if (t < .12) return 'flipping';
  if (t < .14) return 'flatInside';
  if (t < .28) return 'front';
  if (t < .44) return 'walls';
  if (t < .58) return 'backFacade';
  if (t < .66) return 'cover';
  if (t < .76) return 'supports';
  if (t < .995) return 'cakeBoxes';
  return 'closed';
}
