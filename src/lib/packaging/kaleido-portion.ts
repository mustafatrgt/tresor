import {PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The portion cups set in the separator's openings: open trays of thin card, one dessert each. Red lines cut, green
 * lines fold. A base; its two long walls fold up with ears at their ends. Each end wall folds up, then a second panel
 * folds back down inside it over the ears and a tab tucks onto the floor, so the ears are held in between.
 * The print faces out, and the logo is under the base. Units are PDF points with y pointing up; a cup's `sheet` is its
 * die's bounding box, the area its print texture covers.
 */
export type PortionKey = 'wall' | 'ear' | 'end' | 'endInner' | 'tab';

/** A cup's die, measured off its PDF (v = page height − the drawing's y). */
type PortionCut = {
  /** The base. */
  left: number; right: number; front: number; back: number;
  /** The long walls: set back a little from the base's ends, for the end walls; their rims. */
  wallLeft: number; wallRight: number; wallFront: number; wallBack: number;
  /** The ears' rims (cut back a little from the walls'), and their inner and outer edges at each end. */
  earFront: number; earBack: number; earLeft: [number, number]; earRight: [number, number];
  /** Each end: the crease where the inner panel folds back, the tab's crease, its tip; and the tip's two corners. */
  endLeft: [number, number, number]; endRight: [number, number, number]; tip: [number, number];
  sheet: {u: number; v: number; width: number; height: number};
};

export type PortionDie = {
  sheet: {u: number; v: number; width: number; height: number};
  origin: {u: number; v: number};
  /** Outer size, mm: along the long walls, across them, and the walls' height. */
  mm: {length: number; width: number; height: number};
  dieline: Panel<PortionKey>;
  /** The cups come folded: every crease at its final angle. */
  folded: Record<PortionKey, number>;
};

/** The rectangular cups come folded: walls and ears up, the end's inner panel flat back, its tab on the floor. */
export const PORTION_FOLDED: Record<PortionKey, number> = {wall: Math.PI / 2, ear: Math.PI / 2, end: Math.PI / 2, endInner: Math.PI, tab: -Math.PI / 2};

function portionDie(c: PortionCut): PortionDie {
  const hinge = (axis: 'u' | 'v', at: number, from: number, to: number): Hinge => ({axis, at, from, to});
  const panel = (key: PortionKey, poly: Point[], h: Hinge, more: Partial<Panel<PortionKey>> = {}): Panel<PortionKey> =>
    ({key, poly, hinge: h, ...more});
  /** One long wall with its two ears; `rim` is its outer edge, `ear` the ears'. */
  const wall = (crease: number, rim: number, ear: number) => {
    const [lo, hi] = [Math.min(crease, rim), Math.max(crease, rim)];
    return panel('wall', [[c.wallLeft, crease], [c.wallRight, crease], [c.wallRight, rim], [c.wallLeft, rim]], hinge('v', crease, c.wallLeft, c.wallRight), {children: [
      panel('ear', [[c.wallLeft, crease], [c.wallLeft, rim], [c.earLeft[0], ear], [c.earLeft[1], ear], [c.earLeft[1], crease]], hinge('u', c.wallLeft, lo, hi)),
      panel('ear', [[c.wallRight, crease], [c.earRight[1], crease], [c.earRight[1], ear], [c.earRight[0], ear], [c.wallRight, rim]], hinge('u', c.wallRight, lo, hi))
    ]});
  };
  /** One end: the wall, the panel folding back down inside it, the tab tucking onto the floor. */
  const end = (crease: number, [fold, tuck, tip]: [number, number, number]) => {
    const across = (a: number, b: number): Point[] => [[a, c.front], [b, c.front], [b, c.back], [a, c.back]];
    return panel('end', across(crease, fold), hinge('u', crease, c.front, c.back), {children: [
      // Folds back flat onto the end wall, with the ears between: it turns about a point one and a half boards in.
      panel('endInner', across(fold, tuck), hinge('u', fold, c.front, c.back), {pivot: 1.5, children: [
        // Folds the other way, onto the floor: its crease is on the inner face.
        panel('tab', [[tuck, c.front], [tip, c.tip[0]], [tip, c.tip[1]], [tuck, c.back]], hinge('u', tuck, c.front, c.back), {pivot: 1})
      ]})
    ]});
  };
  return {
    sheet: c.sheet,
    origin: {u: (c.left + c.right) / 2, v: (c.front + c.back) / 2},
    mm: {length: (c.right - c.left) * PT_MM, width: (c.back - c.front) * PT_MM, height: (c.wallBack - c.back) * PT_MM},
    dieline: {key: 'base', poly: [[c.left, c.front], [c.right, c.front], [c.right, c.back], [c.left, c.back]], children: [
      wall(c.back, c.wallBack, c.earBack),
      wall(c.front, c.wallFront, c.earFront),
      end(c.left, c.endLeft),
      end(c.right, c.endRight)
    ]},
    folded: PORTION_FOLDED
  };
}

/** Folding boxboard: the dieline sets its long walls back half a millimetre at each end for the end walls. */
export const PORTION_BOARD_MM = .5;

/**
 * Kaleido's cup (KALEIDO-PORSIYON-DUVARLAR-SOS-DESENI-LOGOLU.pdf): a 109 × 40 mm base, 40 mm walls. The sauce drips
 * hang from the rim down the outside of the walls (on the inside, the ears would cover those on the end walls).
 */
export const KALEIDO_PORTION = portionDie({
  left: 300.015, right: 611.826, front: 144.287, back: 257.672,
  wallLeft: 301.432, wallRight: 610.408, wallFront: 30.901, wallBack: 371.058,
  earFront: 32.318, earBack: 369.641, earLeft: [293.047, 237.652], earRight: [618.793, 674.187],
  endLeft: [186.628, 74.66, 32.141], endRight: [725.211, 837.179, 879.699], tip: [141.452, 260.507],
  sheet: {u: 32.141, v: 30.901, width: 847.558, height: 340.157}
});

/** Dolce's cup (DOLCE-PORSIYON-DUVARLAR-RENKLI-YELPAZE-R2.pdf): a 98 × 88 mm base, 40 mm walls, a fan on each. */
export const DOLCE_PORTION = portionDie({
  left: 305.152, right: 582.948, front: 139.916, back: 389.365,
  wallLeft: 306.57, wallRight: 581.53, wallFront: 26.53, wallBack: 502.751,
  earFront: 27.947, earBack: 501.334, earLeft: [298.185, 242.79], earRight: [589.915, 645.31],
  endLeft: [191.766, 79.798, 37.278], endRight: [696.333, 808.302, 850.822], tip: [137.082, 392.2],
  sheet: {u: 37.278, v: 26.53, width: 813.544, height: 476.221}
});

/**
 * Fiesta's cup (FIESTA-PORSIYON-DUVAR-DESENLERI-DIP-HIZALI.pdf): a slice, its base a triangle 120 mm from tip to its
 * 70 mm wide end, with 45 mm walls. The two long walls fold up along the slanting sides; a flap at each one's wide end
 * folds in against the end wall, and at the tip one wall's flap folds in along the other, whose tab tucks over it. The
 * end wall folds up from the wide end; its two side tabs fold in along the long walls. Drawn here as on the PDF page
 * (x across, y down), so `P` turns its points into the sheet's (v = 480 − y).
 */
const P = (x: number, y: number): Point => [x, 480 - y];
const line = (a: Point, b: Point): Hinge => ({axis: 'line', a, b});
const tip = P(100.283, 240.06), nearCorner = P(440.043, 340.632), farCorner = P(440.043, 139.486);
const endNear = P(440.44, 339.272), endFar = P(440.44, 140.847);
/** Half the slice's angle at its tip. */
const HALF = Math.atan2(340.632 - 240.06, 440.043 - 100.283);
const slicePanel = (key: PortionKey, poly: Point[], h: Hinge, children?: Panel<PortionKey>[]): Panel<PortionKey> =>
  ({key, poly, hinge: h, ...(children ? {children} : {})});
export const FIESTA_PORTION: PortionDie = {
  sheet: {u: 28.755, v: 18.271, width: 539.245, height: 443.339},
  origin: {u: (100.283 + 2 * 440.44) / 3, v: 480 - 240.06},
  mm: {length: (440.44 - 100.283) * PT_MM, width: (339.272 - 140.847) * PT_MM, height: (568 - 440.44) * PT_MM},
  dieline: {key: 'base', poly: [tip, nearCorner, endNear, endFar, farCorner], children: [
    slicePanel('wall', [tip, nearCorner, P(404.724, 461.729), P(64.566, 362.516)], line(tip, nearCorner), [
      slicePanel('ear', [endNear, P(473.375, 378.209), P(450.336, 457.201), P(404.724, 461.729)], line(endNear, P(404.724, 461.729))),
      slicePanel('tab', [tip, P(64.566, 362.516), P(28.755, 333.439), P(55.107, 243.09)], line(tip, P(64.566, 362.516)))
    ]),
    slicePanel('wall', [tip, P(64.566, 117.603), P(404.723, 18.39), farCorner], line(tip, farCorner), [
      slicePanel('ear', [endFar, P(404.724, 18.39), P(450.336, 22.918), P(473.375, 101.91)], line(endFar, P(404.724, 18.39))),
      slicePanel('tab', [P(76.157, 157.343), P(88.691, 200.318), P(84.688, 207.658), P(64.791, 209.002), P(53.149, 200.889),
        P(45.839, 176.038), P(51.233, 162.914), P(68.688, 153.27)], line(P(76.157, 157.343), P(88.691, 200.318)))
    ]),
    slicePanel('end', [endFar, P(568, 140.847), P(568, 339.272), endNear], {axis: 'u', at: 440.44, from: endNear[1], to: endFar[1]}, [
      slicePanel('ear', [P(481.799, 339.272), P(475.873, 345.169), P(480.154, 364.647), P(491.202, 373.552), P(517.106, 373.612),
        P(528.195, 364.759), P(532.566, 345.301), P(526.565, 339.272)], {axis: 'v', at: endNear[1], from: 481.799, to: 526.565}),
      slicePanel('ear', [P(481.799, 140.847), P(475.873, 134.949), P(480.154, 115.471), P(491.202, 106.566), P(517.106, 106.506),
        P(528.195, 115.36), P(532.566, 134.818), P(526.565, 140.847)], {axis: 'v', at: endFar[1], from: 481.799, to: 526.565})
    ])
  ]},
  // Walls up; the flaps round the wide corners in along the next wall (the corner is 90° − HALF inside); at the tip,
  // where the walls meet at 2 HALF, the flap and tab fold round onto the other wall.
  folded: {wall: Math.PI / 2, end: Math.PI / 2, ear: Math.PI / 2 + HALF, endInner: 0, tab: Math.PI - 2 * HALF}
};


/**
 * Once the separator stands, the cups are set into its openings one after another, round the wheel: each comes
 * down from above the view and settles gently, a moment after the one before (with the full fold playing in 13 s,
 * about 100 ms apart, half a second each), and the last is in by the time the box stands open.
 */
export const PORTIONS_IN = {start: .744, gap: .0078, fall: .04} as const;
export function portionAt(t: number, index: number) {
  const start = PORTIONS_IN.start + index * PORTIONS_IN.gap;
  return {
    shown: t >= start,
    /** 1 while still above its opening, 0 once it stands on the box's floor. */
    drop: 1 - span(t, start, start + PORTIONS_IN.fall)
  };
}
