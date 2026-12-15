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
  sheet: PortionCut['sheet'];
  origin: {u: number; v: number};
  /** Outer size, mm: along the long walls, across them, and the walls' height. */
  mm: {length: number; width: number; height: number};
  dieline: Panel<PortionKey>;
};

function portionDie(c: PortionCut): PortionDie {
  const hinge = (axis: Hinge['axis'], at: number, from: number, to: number): Hinge => ({axis, at, from, to});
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
    ]}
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

/** The cups come folded: every crease at its final angle. */
export const PORTION_FOLDED: Record<PortionKey, number> = {wall: Math.PI / 2, ear: Math.PI / 2, end: Math.PI / 2, endInner: Math.PI, tab: -Math.PI / 2};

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
