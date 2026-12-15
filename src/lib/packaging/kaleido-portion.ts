import {PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The Kaleido box's portion cup: an open tray of thin card that holds one dessert in each of the separator's eight
 * openings. Taken one to one from KALEIDO-PORSIYON-DUVARLAR-SOS-DESENI-LOGOLU.pdf: red lines cut, green lines fold.
 * A 109 × 40 mm base; its two long walls fold up 40 mm with ears at their ends. Each end wall folds up, then a second
 * panel folds back down inside it over the ears and a tab tucks onto the floor, so the ears are held in between.
 *
 * The print faces out: the sauce drips hang from the rim down the outside of the walls (on the inside, the ears would
 * cover those on the end walls), and the logo is under the base. Units are PDF points with y pointing up;
 * `PORTION_SHEET` is the die's bounding box, the area its print texture covers.
 */
export const PORTION_SHEET = {u: 32.141, v: 30.901, width: 847.558, height: 340.157} as const;
/** Folding boxboard: the dieline sets its long walls back half a millimetre at each end for the end walls. */
export const PORTION_BOARD_MM = .5;

export type PortionKey = 'wall' | 'ear' | 'end' | 'endInner' | 'tab';

const left = 300.015, right = 611.826, front = 144.287, back = 257.672;
const wallLeft = 301.432, wallRight = 610.408, wallFront = 30.901, wallBack = 371.058;
/** Centre of the base. */
export const PORTION_ORIGIN = {u: (left + right) / 2, v: (front + back) / 2} as const;
/** Outer size, mm. */
export const PORTION_MM = {length: (right - left) * PT_MM, width: (back - front) * PT_MM, height: (wallBack - back) * PT_MM} as const;

const hinge = (axis: Hinge['axis'], at: number, from: number, to: number): Hinge => ({axis, at, from, to});
const panel = (key: PortionKey, poly: Point[], h: Hinge, more: Partial<Panel<PortionKey>> = {}): Panel<PortionKey> =>
  ({key, poly, hinge: h, ...more});

/** One long wall with its two ears; `rim` is its outer edge, `ear` the ears' (cut back a little from the rim). */
function wall(crease: number, rim: number, ear: number): Panel<PortionKey> {
  return panel('wall', [[wallLeft, crease], [wallRight, crease], [wallRight, rim], [wallLeft, rim]], hinge('v', crease, wallLeft, wallRight), {children: [
    panel('ear', [[wallLeft, crease], [wallLeft, rim], [293.047, ear], [237.652, ear], [237.652, crease]], hinge('u', wallLeft, Math.min(crease, rim), Math.max(crease, rim))),
    panel('ear', [[wallRight, crease], [674.187, crease], [674.187, ear], [618.793, ear], [wallRight, rim]], hinge('u', wallRight, Math.min(crease, rim), Math.max(crease, rim)))
  ]});
}
/** One end: the wall, the panel folding back down inside it, the tab tucking onto the floor. */
function end(crease: number, fold: number, tuck: number, tip: number): Panel<PortionKey> {
  const across = (a: number, b: number): Point[] => [[a, front], [b, front], [b, back], [a, back]];
  return panel('end', across(crease, fold), hinge('u', crease, front, back), {children: [
    // Folds back flat onto the end wall, with the ears between: it turns about a point one and a half boards in.
    panel('endInner', across(fold, tuck), hinge('u', fold, front, back), {pivot: 1.5, children: [
      // Folds the other way, onto the floor: its crease is on the inner face.
      panel('tab', [[tuck, front], [tip, 141.452], [tip, 260.507], [tuck, back]], hinge('u', tuck, front, back), {pivot: 1})
    ]})
  ]});
}

export const PORTION_DIELINE: Panel<PortionKey> = {
  key: 'base', poly: [[left, front], [right, front], [right, back], [left, back]], children: [
    wall(back, wallBack, 369.641),
    wall(front, wallFront, 32.318),
    end(left, 186.628, 74.66, 32.141),
    end(right, 725.211, 837.179, 879.699)
  ]
};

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
