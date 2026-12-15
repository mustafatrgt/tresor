/**
 * The Kaleido gift box as its printer's dieline: every panel outline and fold line, taken one to one from the
 * "Bıçak ve katlama çizgileri" layer of KALEIDO-DIS-SON-CMYK-BASKI.pdf (and its inner twin). Units are PDF points
 * with y pointing up, on a 1742.77 × 2501.03 pt sheet. Free of any rendering library, so the panel's 3D mockup and
 * a later mobile app can fold the same data.
 *
 * The box is a pizza-style mailer (close to FEFCO 0427): a base, a single front wall with ears, double side walls
 * that roll over and lock into slots in the base, a back wall, and a lid with side flaps and a front flap whose
 * rounded ears tuck between the side wall layers.
 */

export type Point = readonly [u: number, v: number];
/**
 * A fold: the straight crease `u = at` (axis 'u') or `v = at` (axis 'v'), from `from` to `to` along it; or a slanting
 * crease from `a` to `b` (axis 'line').
 */
export type Hinge = {axis: 'u' | 'v'; at: number; from: number; to: number} | {axis: 'line'; a: Point; b: Point};
/** Joints fold in this order; the keys name a step of the folding timeline. */
export type FoldKey = 'front' | 'frontWing' | 'back' | 'backWing' | 'lid' | 'lidSide' | 'lidFront' | 'lidEar' | 'side' | 'strip' | 'inner';
export type Panel<Key extends string = FoldKey> = {
  key: Key | 'base';
  poly: Point[];
  /** Openings cut through the panel. */
  holes?: Point[][];
  /** Crease to the parent panel; absent only on the base. */
  hinge?: Hinge;
  /**
   * The face its crease turns about, in boards from the sheet's outside face; the frame's own by default. A panel
   * folded flat back on its neighbour turns about a point off both faces, to leave room for what it closes over.
   */
  pivot?: number;
  /** Millimetres the panel moves outward once folded, where the real board slips between two layers. */
  slide?: number;
  /** A panel that bends rather than folding flat (paper easing between two folds): meshed finely, this many points at most between its mesh points. */
  bend?: number;
  children?: Panel<Key>[];
};

export const SHEET = {width: 1742.7666, height: 2501.0345} as const;
export const PT_MM = 25.4 / 72;
/** E-flute board. */
export const BOARD_MM = 1.5;
/** Centre of the base: the scene's origin. */
export const ORIGIN = {u: SHEET.width / 2, v: (170.517 + 1162.643) / 2} as const;

/** Outside dimensions of the closed box in millimetres. */
export const BOX_MM = {
  width: (1380.911 - 361.856) * PT_MM,
  depth: (1162.643 - 170.517) * PT_MM + BOARD_MM,
  height: (361.856 - 191.777) * PT_MM
} as const;

function bezier(p0: Point, c1: Point, c2: Point, p3: Point, steps: number): Point[] {
  return Array.from({length: steps}, (_, i) => {
    const t = (i + 1) / steps, s = 1 - t;
    return [
      s * s * s * p0[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * p3[0],
      s * s * s * p0[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * p3[1]
    ] as const;
  });
}
const rect = (u0: number, v0: number, u1: number, v1: number): Point[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const hinge = (axis: 'u' | 'v', at: number, from: number, to: number): Hinge => ({axis, at, from, to});
/** The dieline is symmetric about the sheet's vertical centre: right-hand parts are the left ones mirrored. */
const mirror = (poly: Point[]): Point[] => poly.map(([u, v]) => [SHEET.width - u, v] as const).reverse();
const mirrorHinge = (h: Hinge): Hinge => h.axis === 'u' ? {...h, at: SHEET.width - h.at} : h;
const pair = (poly: Point[], h: Hinge, key: FoldKey, extra: Partial<Panel> = {}): Panel[] => [
  {key, poly, hinge: h, ...extra},
  {key, poly: mirror(poly), hinge: mirrorHinge(h), ...extra}
];

/** The slots the inner side walls' tabs lock into, cut into the base along both side creases. */
const SLOTS = [[315.792, 432.013], [901.147, 1017.368]] as const;
const base = (() => {
  const left = 361.856, right = 1380.911, front = 170.517, back = 1162.643, depth = 375.32 - 361.856;
  const poly: Point[] = [[left, front], [right, front]];
  for (const [a, b] of SLOTS) poly.push([right, a], [right - depth, a], [right - depth, b], [right, b]);
  poly.push([right, back], [left, back]);
  for (const [a, b] of [...SLOTS].reverse()) poly.push([left, b], [left + depth, b], [left + depth, a], [left, a]);
  return poly;
})();

const outerSide = rect(191.777, 170.517, 361.856, 1162.643);
const strip: Point[] = [[180.438, 174.769], [191.777, 170.517], [191.777, 1162.643], [180.438, 1158.391]];
const innerSide: Point[] = [
  [180.438, 174.769], [180.438, 1158.391], [16.029, 1158.391],
  [16.029, 1014.533], [4.69, 1014.533], [4.69, 903.982], [16.029, 903.982],
  [16.029, 429.179], [4.69, 429.179], [4.69, 318.627], [16.029, 318.627], [16.029, 174.769]
];
const lidSide: Point[] = [
  [375.32, 1335.811],
  ...bezier([375.32, 1335.811], [375.32, 1338.843], [373.456, 1341.563], [370.628, 1342.657], 4),
  [236.874, 1380.817],
  ...bezier([236.874, 1380.817], [219.83, 1385.679], [208.076, 1401.255], [208.076, 1418.979], 8),
  [208.076, 2231.358],
  ...bezier([208.076, 2231.358], [208.076, 2247.806], [218.223, 2262.55], [233.586, 2268.425], 8),
  [371.167, 2321.038],
  [375.32, 2326.856]
];
const lidEar: Point[] = [
  [366.816, 2335.76], [238.794, 2335.76],
  ...bezier([238.794, 2335.76], [236.742, 2335.76], [234.698, 2336], [232.702, 2336.474], 3),
  ...bezier([232.702, 2336.474], [218.539, 2339.839], [209.785, 2354.047], [213.15, 2368.21], 8),
  ...bezier([213.15, 2368.21], [230.272, 2440.284], [292.839, 2492.455], [366.816, 2496.344], 18)
];

const sideWall = (mirrored: boolean): Panel => {
  const m = (poly: Point[]) => mirrored ? mirror(poly) : poly, mh = (h: Hinge) => mirrored ? mirrorHinge(h) : h;
  return {key: 'side', poly: m(outerSide), hinge: mh(hinge('u', 361.856, 170.517, 1162.643)), children: [
    {key: 'strip', poly: m(strip), hinge: mh(hinge('u', 191.777, 170.517, 1162.643)), children: [
      {key: 'inner', poly: m(innerSide), hinge: mh(hinge('u', 180.438, 174.769, 1158.391))}
    ]}
  ]};
};

export const KALEIDO_DIELINE: Panel = {
  key: 'base', poly: base, children: [
    {key: 'front', poly: rect(371.777, 4.69, 1370.99, 170.517), hinge: hinge('v', 170.517, 371.777, 1370.99), children: [
      // The front wall's ears slide between the side wall's two layers.
      ...pair(rect(116.659, 4.69, 371.777, 163.431), hinge('u', 371.777, 4.69, 166.974), 'frontWing', {slide: BOARD_MM})
    ]},
    {key: 'back', poly: rect(366.108, 1162.643, 1376.659, 1332.7), hinge: hinge('v', 1162.643, 366.108, 1376.659), children: [
      ...pair(rect(110.99, 1169.73, 366.108, 1328.47), hinge('u', 366.108, 1166.186, 1328.47), 'backWing'),
      {key: 'lid', poly: rect(375.32, 1332.7, 1367.446, 2329.1), hinge: hinge('v', 1332.7, 375.32, 1367.446), children: [
        ...pair(lidSide, hinge('u', 375.32, 1335.811, 2326.856), 'lidSide'),
        {key: 'lidFront', poly: rect(366.816, 2329.1, 1375.951, 2496.344), hinge: hinge('v', 2329.1, 376, 1366.7), children: [
          ...pair(lidEar, hinge('u', 366.816, 2335.76, 2496.344), 'lidEar')
        ]}
      ]}
    ]},
    sideWall(false),
    sideWall(true)
  ]
};

/* ── Folding timeline: t = 0 is the flat sheet print side up, t = 1 the closed box ── */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => x * x * (3 - 2 * x);
export const span = (t: number, a: number, b: number) => ease(clamp01((t - a) / (b - a)));
const RIGHT = Math.PI / 2, DEG = Math.PI / 180;

/** The sheet turns over (print side down) during the first part of the timeline. */
export const FLIP_END = 0.12;
/** Where the lid stands open, slightly leaning back, with every other panel folded. */
export const OPEN_T = 0.84;
export const flipAt = (t: number) => span(t, 0, FLIP_END);

/** Fold angle of each joint, in radians, towards the board's inner side. */
export function foldAngles(t: number): Record<FoldKey, number> {
  return {
    frontWing: span(t, .14, .23) * RIGHT,
    backWing: span(t, .16, .25) * RIGHT,
    front: span(t, .22, .35) * RIGHT,
    back: span(t, .30, .43) * RIGHT,
    lid: -18 * DEG * span(t, .34, .46) + 108 * DEG * span(t, .86, 1),
    side: span(t, .44, .56) * RIGHT,
    strip: span(t, .56, .67) * RIGHT,
    inner: span(t, .58, .73) * RIGHT,
    lidSide: span(t, .72, .80) * RIGHT,
    lidFront: span(t, .74, .82) * RIGHT,
    lidEar: span(t, .80, .86) * RIGHT
  };
}

export type FoldStage = 'flatPrint' | 'flipping' | 'flatInside' | 'front' | 'back' | 'sides' | 'lidFlaps' | 'closing' | 'closed';
export function foldStage(t: number): FoldStage {
  if (t < .005) return 'flatPrint';
  if (t < FLIP_END) return 'flipping';
  if (t < .14) return 'flatInside';
  if (t < .30) return 'front';
  if (t < .44) return 'back';
  if (t < .74) return 'sides';
  if (t < .86) return 'lidFlaps';
  if (t < .995) return 'closing';
  return 'closed';
}
