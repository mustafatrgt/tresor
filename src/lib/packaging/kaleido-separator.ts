import {BOARD_MM, PT_MM, span, type Hinge, type Panel, type Point} from './kaleido-dieline';

/**
 * The Kaleido die's separator: a printed platform standing in the box, with openings the desserts sit in. Taken one to
 * one from KALEIDO-SEPARATOR-SON-CMYK-BASKI.pdf: the outline and creases from its "Bıçak ve katlama çizgileri" layer,
 * the openings from the rectangles drawn on its design. Dolce's separator (DOLCE-SEPARATOR-SON-CMYK-BASKI.pdf) is cut
 * on the same outline, with other openings. A square base whose four
 * flaps fold down, away from the print, into 30 mm legs it stands on; their ends are cut back 5 mm so the corners
 * clear each other. Units are PDF points with y pointing up; `SEPARATOR_SHEET` is the die's bounding box, the area
 * its print texture covers.
 */
export const SEPARATOR_SHEET = {u: 12.981, v: 13.852, width: 1131.025, height: 1136.692} as const;
/** Same E-flute board as the box. */
export const SEPARATOR_BOARD_MM = BOARD_MM;

const left = 98.021, right = 1058.966, front = 98.891, back = 1065.505;
const outLeft = 12.981, outRight = 1144.006, outFront = 13.852, outBack = 1150.544, taper = 14.173;
/** Centre of the base: where it sits over the box's centre. */
export const SEPARATOR_ORIGIN = {u: (left + right) / 2, v: (front + back) / 2} as const;

/** The platform, mm: its top, and how high it stands on its folded-down flaps. */
export const SEPARATOR_MM = {
  width: (right - left) * PT_MM,
  depth: (back - front) * PT_MM,
  height: (left - outLeft) * PT_MM
} as const;

const hinge = (axis: 'u' | 'v', at: number, from: number, to: number): Hinge => ({axis, at, from, to});
const flap = (poly: Point[], h: Hinge): Panel<'flap'> => ({key: 'flap', poly, hinge: h});

/**
 * Kaleido's eight openings, set like the spokes of a wheel round the printed rosette, 112 × 42 mm each. Each starts
 * with a long side: the cup set in it lies along that side.
 */
export const KALEIDO_OPENINGS: readonly Point[][] = [
  [[709.703, 463.416], [1003.016, 341.921], [1048.577, 451.914], [755.264, 573.409]],
  [[755.263, 590.985], [1048.577, 712.479], [1003.016, 822.472], [709.702, 700.978]],
  [[697.274, 713.406], [818.769, 1006.72], [708.776, 1052.28], [587.281, 758.966]],
  [[569.705, 758.967], [448.21, 1052.281], [338.218, 1006.721], [459.712, 713.407]],
  [[447.284, 700.978], [153.971, 822.472], [108.41, 712.48], [401.724, 590.985]],
  [[401.724, 573.409], [108.41, 451.914], [153.971, 341.922], [447.284, 463.416]],
  [[459.713, 450.987], [338.218, 157.673], [448.211, 112.113], [569.706, 405.427]],
  [[587.282, 405.427], [708.777, 112.114], [818.769, 157.674], [697.275, 450.987]]
];

/** Dolce's six openings, three by two, 90 × 100 mm each; listed from a long (100 mm) side, as Kaleido's are. */
const DOLCE_COLUMNS = [[167.47, 422.588], [450.934, 706.052], [734.399, 989.517]], DOLCE_ROWS = [[284.559, 568.024], [596.371, 879.835]];
export const DOLCE_OPENINGS: readonly Point[][] = DOLCE_ROWS.flatMap(([v0, v1]) =>
  DOLCE_COLUMNS.map(([u0, u1]): Point[] => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]));

/**
 * Fiesta's eight openings, slices round the printed star, each 125 mm from its tip (toward the centre) to its 73 mm
 * wide end; listed tip first. Drawn as on the PDF page (y down): v = 1165 − y.
 */
const FIESTA_SLICES = [
  [[639.236, 582.803], [992.352, 479.811], [992.352, 685.795]], [[621.445, 625.754], [943.962, 802.618], [798.309, 948.271]],
  [[578.494, 643.545], [681.486, 996.661], [475.502, 996.661]], [[535.542, 625.754], [358.678, 948.271], [213.025, 802.618]],
  [[517.751, 582.803], [164.635, 685.795], [164.635, 479.811]], [[535.542, 539.852], [213.025, 362.988], [358.678, 217.335]],
  [[578.494, 522.061], [475.502, 168.945], [681.486, 168.945]], [[621.445, 539.852], [798.309, 217.335], [943.962, 362.988]]
] as const;
export const FIESTA_OPENINGS: readonly Point[][] = FIESTA_SLICES.map(slice => slice.map(([x, y]): Point => [x, 1165 - y]));

export const separatorDieline = (openings: readonly Point[][]): Panel<'flap'> => ({
  key: 'base', poly: [[left, front], [right, front], [right, back], [left, back]], holes: [...openings], children: [
    flap([[left, front], [left, back], [outLeft, back - taper], [outLeft, front + taper]], hinge('u', left, front, back)),
    flap([[right, front], [outRight, front + taper], [outRight, back - taper], [right, back]], hinge('u', right, front, back)),
    flap([[left, front], [left + taper, outFront], [right - taper, outFront], [right, front]], hinge('v', front, left, right)),
    flap([[left, back], [right, back], [right - taper, outBack], [left + taper, outBack]], hinge('v', back, left, right))
  ]
});

/**
 * The separator joins the box's folding timeline once the walls stand: it comes down from above into the box, its
 * flaps folding down as it falls, and stands in place on them before the portion cups follow it in. Its flaps fold the
 * other way from the box's panels, away from the print: the angle is negative.
 */
export const SEPARATOR_IN = {start: .67, end: .74} as const;
export function separatorAt(t: number) {
  return {
    shown: t >= SEPARATOR_IN.start,
    flap: -span(t, .67, .72) * Math.PI / 2,
    /** 1 while still high above the box, 0 once it stands on the box's floor. */
    drop: 1 - span(t, .68, SEPARATOR_IN.end)
  };
}
