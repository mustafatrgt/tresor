import {BOARD_MM, PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The Kaleido box's separator: a printed tray laid on the box's floor, with the desserts set into its printed
 * places. Taken one to one from the "Bıçak ve katlama çizgileri" layer of KALEIDO-SEPARATOR-SON-CMYK-BASKI.pdf:
 * a square base whose four flaps fold up, print side inwards, into a 30 mm rim; their ends are cut back 5 mm so the
 * corners clear each other. Units are PDF points with y pointing up; `SEPARATOR_SHEET` is the die's bounding box,
 * the area its print texture covers.
 */
export const SEPARATOR_SHEET = {u: 12.981, v: 13.852, width: 1131.025, height: 1136.692} as const;
/** Same E-flute board as the box. */
export const SEPARATOR_BOARD_MM = BOARD_MM;

const left = 98.021, right = 1058.966, front = 98.891, back = 1065.505;
const outLeft = 12.981, outRight = 1144.006, outFront = 13.852, outBack = 1150.544, taper = 14.173;
/** Centre of the base: where it sits over the box's centre. */
export const SEPARATOR_ORIGIN = {u: (left + right) / 2, v: (front + back) / 2} as const;

/** Inside dimensions of the tray, mm: the base, and how high its rim stands. */
export const SEPARATOR_MM = {
  width: (right - left) * PT_MM,
  depth: (back - front) * PT_MM,
  height: (left - outLeft) * PT_MM
} as const;

const hinge = (axis: Hinge['axis'], at: number, from: number, to: number): Hinge => ({axis, at, from, to});
const flap = (poly: Point[], h: Hinge): Panel<'flap'> => ({key: 'flap', poly, hinge: h});

export const SEPARATOR_DIELINE: Panel<'flap'> = {
  key: 'base', poly: [[left, front], [right, front], [right, back], [left, back]], children: [
    flap([[left, front], [left, back], [outLeft, back - taper], [outLeft, front + taper]], hinge('u', left, front, back)),
    flap([[right, front], [outRight, front + taper], [outRight, back - taper], [right, back]], hinge('u', right, front, back)),
    flap([[left, front], [left + taper, outFront], [right - taper, outFront], [right, front]], hinge('v', front, left, right)),
    flap([[left, back], [right, back], [right - taper, outBack], [left + taper, outBack]], hinge('v', back, left, right))
  ]
};

/**
 * The separator joins the box's folding timeline once the walls stand: it comes down from above into the box, its
 * flaps rising as it falls, and lies in place by the time the box stands open.
 */
export const SEPARATOR_IN = {start: .74, end: .84} as const;
export function separatorAt(t: number) {
  return {
    shown: t >= SEPARATOR_IN.start,
    flap: span(t, .74, .80) * Math.PI / 2,
    /** 1 while still high above the box, 0 once it lies on the box's floor. */
    drop: 1 - span(t, .76, SEPARATOR_IN.end)
  };
}
