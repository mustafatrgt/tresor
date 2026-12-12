import {useId} from 'react';

// One bay of the stoa, drawn in the units of the façade's repeat drawing. A bay is 346 wide: the photo sits
// at x 24–322 (298 wide, 4:5, arch radius 149, centre 173/193) and x 0 and 346 are the axes of the columns
// that stand in the gaps to the neighbouring photos. The viewBox frames exactly the photo, so everything
// scales with the card; the card's side padding in globals.css keeps the gap at 48/298 of the photo.
//
// Top to bottom: palmette antefixes over the columns, cornice, dentils, meander frieze and architrave
// (y −51 to 16); the fans carved in the spandrels and the arch's two contours; the impost the arches spring
// from (y 133); the Ionic column (capital 144–164, fluted shaft, Attic base to 416.5, the foot of the photo);
// the three steps of the stylobate (to 423.5). The podium under it, which holds the product's name, is CSS.
//
// Every card draws its whole bay and the column on its left axis. The column on its right axis and the ends
// of the entablature are drawn too, and globals.css shows them only on the first and last card of a row.

const R = 346;
const n = (v: number) => +v.toFixed(2);
const range = (from: number, to: number) => Array.from({length: to - from}, (_, i) => from + i);

/** Half of the fan in a spandrel: five petals and the half petal on the column's axis, rising from the impost. */
const petals = [
  'M0 26.6341C3.6254 26.6341 7.2507 29.1341 6.8 34.1341Q1.9445 88 .95 130',
  'M2.85 130Q4.2695 88 11.2 34.3638C12.4921 24.3638 27.987 25.7836 24.8 35.7836Q8.1585 88 4.75 130',
  'M6.65 130Q10.4835 88 29.2 36.4727C32.8323 26.4727 48.6387 29.3123 42.8 39.3123Q14.3725 88 8.55 130',
  'M10.45 130Q16.6975 88 47.2 40.4607C53.6163 30.4607 70.0915 34.7203 60.8 44.7203Q20.5865 88 12.35 130',
  'M14.25 130Q22.9115 88 65.2 46.328C75.3479 36.328 93.2473 42.0074 78.8 52.0074Q26.8005 88 16.15 130'
];

/** Half of the impost: a slab out to where the arch's outer contour lands, then a cavetto down to the capital. */
const impost = 'M0 133H30.084L28 137H0M28 137Q20.5 138.5 19 144H0';

// The entablature. Twenty-one keys of the meander and forty-two dentils fill one bay exactly, with a space
// centred on each column's axis, so the bands run on from bay to bay without a seam.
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
 * The end of a row past its last column, on the side `d` of the axis at `o`: the architrave and frieze stop
 * flush with the capital, the cornice and the steps of the stylobate project a little further, and the
 * impost has a plain face, since no arch lands on it. The wall above the impost ends in a straight edge
 * under the end of the architrave, and the petal on the column's axis is drawn whole against it (`petal`
 * places its outer half), so the last fan closes instead of stopping at a cut.
 */
function end(o: number, d: 1 | -1) {
  const x = (v: number) => n(o + d * v);
  return {
    tone: {x: Math.min(o, x(17.74)), width: 17.74},
    main: `M${o} 16H${x(17.74)}V-21H${x(22.74)}V-27Q${x(26.2)} -28 ${x(26.74)} -32H${o}`
      + `M${o} 4H${x(17.74)}M${o} -12H${x(17.74)}M${o} -21H${x(17.74)}`
      + `M${x(17.74)} 16V133M${o} 133H${x(19)}V144H${o}M${o} 137H${x(19)}`
      + `M${o} 416.5H${x(21.5)}V420H${x(23.5)}V423.5H${o}M${o} 420H${x(21.5)}`,
    fine: `M${o} 10H${x(17.74)}M${o} 2H${x(17.74)}M${o} -27H${x(22.74)}${key(d === 1 ? 21 : -1)}`,
    dentils: (d === 1 ? [42, 43] : [-1, -2]).map(dentil).join(''),
    petal: d === 1 ? `translate(${o} 0)` : 'scale(-1 1)'
  };
}
const ends = {start: end(0, -1), end: end(R, 1)};

// The column, on the axis x 0.
const volute = (() => {
  const cx = -12.6, cy = 154.1, radius = 6.5, turns = 1.75, steps = Math.round(turns * 18);
  return range(0, steps + 1).map(i => {
    const t = i / steps, angle = -Math.PI / 2 - t * turns * 2 * Math.PI, r = radius * (1 - .8 * t);
    return `${i ? 'L' : 'M'}${n(cx + r * Math.cos(angle))} ${n(cy + r * Math.sin(angle))}`;
  }).join('');
})();
const capital = 'M-19 144V147.6H19V144M-7.2 153.6Q0 156.6 7.2 153.6';
const echinus = 'M-5.4 156.4A1.8 2.9 0 0 0 -1.8 156.4A1.8 2.9 0 0 0 1.8 156.4A1.8 2.9 0 0 0 5.4 156.4';
const shaft = 'M-12 163.8Q-13.6 290 -14 397H14Q13.6 290 12 163.8Z';
// The arrises between the flutes, as fractions of the shaft's half width (it tapers from 12 to 14), and the
// rounded heads and feet of the flutes between them. The outermost pair is left out on phones.
const arris = (f: number) => `M${n(12 * f)} 166.6Q${n(13.6 * f)} 290 ${n(14 * f)} 394.4`;
const flute = (a: number, b: number) => `M${n(12 * a)} 166.6A${n(6 * (b - a))} 1.5 0 0 1 ${n(12 * b)} 166.6`
  + `M${n(14 * a)} 394.4A${n(7 * (b - a))} 1.5 0 0 0 ${n(14 * b)} 394.4`;
const flutes = {
  inner: [-.6, -.22, .22, .6].map(arris).join('') + flute(-.6, -.22) + flute(-.22, .22) + flute(.22, .6),
  outer: [-.87, .87].map(arris).join('') + flute(-.87, -.6) + flute(.6, .87)
};
const base = 'M-15 401.6Q-13.4 404 -16.6 406.2M15 401.6Q13.4 404 16.6 406.2M-19.5 411H19.5V416.5H-19.5Z';
/** The palmette antefix on the cornice: its foot, the leaf on the axis and the two leaves of one side. */
const antefix = {
  foot: 'M-5 -32V-34H5V-32',
  axis: 'M0 -34C-2.6 -39 -2.6 -46 0 -51C2.6 -46 2.6 -39 0 -34',
  side: 'M1.2 -34.2C4.5 -37 7.5 -42 6.6 -47.5C3.6 -44.5 1.6 -40 1.2 -34.2M2.4 -34C7 -35 11.6 -38.4 12.2 -43.4C8 -42.2 4.4 -38.6 2.4 -34'
};
const mirror = 'scale(-1 1)';

export function ArchOrnament() {
  const id = useId().replace(/[^\w-]/g, '');
  const half = `${id}half`, column = `${id}column`, shade = `${id}shade`;
  return <svg className="arch-ornament" viewBox="24 44 298 372.5" aria-hidden="true" focusable="false">
    <defs>
      {/* A soft shadow down both sides of the shaft, so it reads as round. */}
      <linearGradient id={shade}>
        <stop offset="0" stopOpacity=".3"/><stop offset=".32" stopOpacity="0"/>
        <stop offset=".64" stopOpacity="0"/><stop offset="1" stopOpacity=".36"/>
      </linearGradient>
      <g id={half}>
        <g className="arch-ornament-fan">{petals.map(d => <path key={d} d={d}/>)}</g>
        <path d={impost}/>
      </g>
      <g id={column}>
        <path className="arch-ornament-leaf" d={antefix.axis}/>
        <path className="arch-ornament-leaf" d={antefix.side}/>
        <path className="arch-ornament-leaf" d={antefix.side} transform={mirror}/>
        <path d={antefix.foot}/>
        <path d={capital}/>
        <path d={volute}/>
        <path d={volute} transform={mirror}/>
        <circle className="arch-ornament-eye" cx="-12.6" cy="154.1" r=".9"/>
        <circle className="arch-ornament-eye" cx="12.6" cy="154.1" r=".9"/>
        <path className="arch-ornament-fine" d={echinus}/>
        <rect x="-12.4" y="161.2" width="24.8" height="2.6" rx="1.3"/>
        <path d={shaft} fill={`url(#${shade})`}/>
        <path className="arch-ornament-fine" d={flutes.inner}/>
        <path className="arch-ornament-fine arch-ornament-flute-outer" d={flutes.outer}/>
        <rect x="-15.6" y="397.4" width="31.2" height="4.2" rx="2.1"/>
        <rect x="-17.8" y="406.2" width="35.6" height="4.8" rx="2.4"/>
        <path d={base}/>
      </g>
    </defs>
    {/* The entablature and the stylobate, from axis to axis. */}
    <rect className="arch-ornament-tone" x="0" y="-12" width={R} height="16"/>
    <path className="arch-ornament-dentils" d={range(0, 42).map(dentil).join('')}/>
    <path d={courses}/>
    <path className="arch-ornament-fine" d={fasciae + range(0, 21).map(key).join('')}/>
    <path d={stylobate}/>
    {/* The arch: the archivolt 6 outside the photo and the outer contour 12 outside it, both landing on the imposts. */}
    <path d="M30.084 133A155 155 0 0 1 315.916 133"/>
    <path className="arch-ornament-contour" d="M23.598 133A161 161 0 0 1 322.402 133"/>
    <use href={`#${half}`}/>
    <use href={`#${half}`} transform={`translate(${R} 0) ${mirror}`}/>
    <use href={`#${column}`}/>
    {(['start', 'end'] as const).map(side => <g key={side} className={`arch-ornament-${side}`}>
      <rect className="arch-ornament-tone" x={ends[side].tone.x} y="-12" width={ends[side].tone.width} height="16"/>
      <path className="arch-ornament-dentils" d={ends[side].dentils}/>
      <path d={ends[side].main}/>
      <path className="arch-ornament-fan" d={petals[0]} transform={ends[side].petal}/>
      <path className="arch-ornament-fine" d={ends[side].fine}/>
      {side === 'end' ? <use href={`#${column}`} transform={`translate(${R} 0)`}/> : null}
    </g>)}
  </svg>;
}
