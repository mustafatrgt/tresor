import {useId} from 'react';

// One bay of the arcade, drawn in the units of the façade's repeat drawing. A bay is 346 wide: the photo sits
// at x 24–322 (298 wide, 4:5, arch radius 149, centre 173/193) and x 0 and 346 are the edges of the bay. The
// viewBox frames exactly the photo, so everything scales with the card; the card's side padding in
// globals.css keeps the gap at 48/298 of the photo.
//
// Top to bottom: cornice, dentils, meander frieze and architrave (y −32 to 16); the arch's two contours,
// 6 and 12 outside the photo, which come down straight to its foot (y 416.5); the three lines of the
// stylobate (to 423.5). The podium under it, which holds the product's name, is CSS, and so is the
// frame that carries the contours on down to its foot.
//
// The arches stand side by side with no column between them, as in the reference: a row has one column at
// each end (StoaColumn below), running from under the architrave down to the foot of the podium. Every card
// draws the ends of the entablature too, and globals.css shows them only on the first and last card of a row.

const R = 346;
const n = (v: number) => +v.toFixed(2);
const range = (from: number, to: number) => Array.from({length: to - from}, (_, i) => from + i);

// The entablature. Twenty-one keys of the meander and forty-two dentils fill one bay exactly, with a space
// centred on each bay's edge, so the bands run on from bay to bay without a seam.
const KEY = R / 21;
const DENTIL = R / 42;
const key = (i: number) => {
  const x = (KEY - 12) / 2 + i * KEY;
  return `M${n(x)} 2V-10H${n(x + 12)}V-2H${n(x + 4)}V-6H${n(x + 8)}`;
};
const dentil = (i: number) => `M${n((DENTIL - 4) / 2 + i * DENTIL)} -19.5h4v5h-4z`;
const courses = [16, 4, -12, -21, -32].map(y => `M-.2 ${y}H${R + .2}`).join('');
const fasciae = [10, 2, -27].map(y => `M-.2 ${y}H${R + .2}`).join('');
const stylobate = [416.5, 420, 423.5].map(y => `M-.2 ${y}H${R + .2}`).join('');

/**
 * The end of a row, past the edge at `o` on the side `d`: the architrave and frieze stop flush with the
 * column's capital, and the cornice projects a little further.
 */
function end(o: number, d: 1 | -1) {
  const x = (v: number) => n(o + d * v);
  return {
    tone: {x: Math.min(o, x(24)), width: 24},
    main: `M${o} 16H${x(24)}V-21H${x(29)}V-27Q${x(32.46)} -28 ${x(33)} -32H${o}`
      + `M${o} 4H${x(24)}M${o} -12H${x(24)}M${o} -21H${x(24)}`,
    fine: `M${o} 10H${x(24)}M${o} 2H${x(24)}M${o} -27H${x(29)}${key(d === 1 ? 21 : -1)}${key(d === 1 ? 22 : -2)}`,
    dentils: (d === 1 ? [42, 43, 44] : [-1, -2, -3]).map(dentil).join('')
  };
}
const ends = {start: end(0, -1), end: end(R, 1)};

export function ArchOrnament() {
  return <svg className="arch-ornament" viewBox="24 44 298 372.5" aria-hidden="true" focusable="false">
    {/* The entablature and the stylobate, from edge to edge. */}
    <rect className="arch-ornament-tone" x="0" y="-12" width={R} height="16"/>
    <path className="arch-ornament-dentils" d={range(0, 42).map(dentil).join('')}/>
    <path d={courses}/>
    <path className="arch-ornament-fine" d={fasciae + range(0, 21).map(key).join('')}/>
    <path d={stylobate}/>
    {/* The arch: the archivolt 6 outside the photo and the outer contour 12 outside it, straight down to its foot. */}
    <path d="M18 416.5V193A155 155 0 0 1 328 193V416.5"/>
    <path className="arch-ornament-contour" d="M12 416.5V193A161 161 0 0 1 334 193V416.5"/>
    {(['start', 'end'] as const).map(side => <g key={side} className={`arch-ornament-${side}`}>
      <rect className="arch-ornament-tone" x={ends[side].tone.x} y="-12" width={ends[side].tone.width} height="16"/>
      <path className="arch-ornament-dentils" d={ends[side].dentils}/>
      <path d={ends[side].main}/>
      <path className="arch-ornament-fine" d={ends[side].fine}/>
    </g>)}
  </svg>;
}

// The column at the end of a row, in the same units, on the axis x 0: 46 wide at the capital and the plinth,
// a fluted shaft 32 wide between them. Its drawings are in units of 35, scaled up by the CSS width. The capital and the base are drawn; the shaft is CSS, so the column
// runs from under the architrave to the foot of the podium however tall the podium grows.
const volute = (cx: number, d: 1 | -1) => {
  const cy = 7.6, radius = 3.6, turns = 1.6, steps = 28;
  return range(0, steps + 1).map(i => {
    const t = i / steps, angle = -Math.PI / 2 - d * t * turns * 2 * Math.PI, r = radius * (1 - .78 * t);
    return `${i ? 'L' : 'M'}${n(cx + r * Math.cos(angle))} ${n(cy + r * Math.sin(angle))}`;
  }).join('');
};

/** A solid, fluted Ionic column in cream and champagne gold, standing at the `side` end of a row. */
export function StoaColumn({side}: {side: 'start' | 'end'}) {
  const fill = `${useId().replace(/[^\w-]/g, '')}fill`;
  return <span className={`stoa-column stoa-column-${side}`} aria-hidden="true">
    <svg className="stoa-column-capital" viewBox="-17.5 0 35 15" focusable="false">
      <defs>
        <linearGradient id={fill}>
          <stop className="stoa-column-dark" offset="0"/><stop className="stoa-column-light" offset=".4"/>
          <stop className="stoa-column-light" offset=".58"/><stop className="stoa-column-dark" offset="1"/>
        </linearGradient>
      </defs>
      <rect x="-17.25" y=".25" width="34.5" height="2.9" fill={`url(#${fill})`}/>
      <path d="M-13.6 3.15H13.6V7.4Q6 9.6 0 9.6Q-6 9.6 -13.6 7.4Z" fill={`url(#${fill})`}/>
      <circle cx="-13.4" cy="7.6" r="3.9" fill={`url(#${fill})`}/>
      <circle cx="13.4" cy="7.6" r="3.9" fill={`url(#${fill})`}/>
      <path className="stoa-column-line" d={volute(-13.4, 1) + volute(13.4, -1)}/>
      <path className="stoa-column-line" d="M-8.4 6.4A1.4 2 0 0 0 -5.6 6.4A1.4 2 0 0 0 -2.8 6.4A1.4 2 0 0 0 0 6.4A1.4 2 0 0 0 2.8 6.4A1.4 2 0 0 0 5.6 6.4A1.4 2 0 0 0 8.4 6.4"/>
      <rect x="-12.25" y="11.4" width="24.5" height="2.2" rx="1.1" fill={`url(#${fill})`}/>
      <path d="M-11.5 13.6V15M11.5 13.6V15"/>
    </svg>
    <span className="stoa-column-shaft"/>
    <svg className="stoa-column-base" viewBox="-17.5 0 35 13" focusable="false">
      <path d="M-11.5 0V.6M11.5 0V.6"/>
      <rect x="-13.25" y=".6" width="26.5" height="2.8" rx="1.4" fill={`url(#${fill})`}/>
      <path d="M-12.4 3.4Q-11.2 4.6 -14.6 5.4H14.6Q11.2 4.6 12.4 3.4" fill={`url(#${fill})`}/>
      <rect x="-15.25" y="5.4" width="30.5" height="3" rx="1.5" fill={`url(#${fill})`}/>
      <rect x="-17.25" y="8.4" width="34.5" height="4.35" fill={`url(#${fill})`}/>
    </svg>
  </span>;
}
