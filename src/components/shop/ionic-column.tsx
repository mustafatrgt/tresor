import {useId} from 'react';

// A simplified Ionic column, drawn in three parts: the capital and base keep their proportions while
// the fluted shaft stretches to whatever height the product rows need. Light comes from the left.

const f2 = (n: number) => n.toFixed(2);

/** Logarithmic spiral for a volute, starting at the top of the circle. */
function spiral(cx: number, cy: number, r0: number, r1: number, turns: number, dir: 1 | -1) {
  const steps = Math.round(turns * 40), k = Math.log(r0 / r1) / (turns * 2 * Math.PI);
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * turns * 2 * Math.PI, r = r0 * Math.exp(-k * t), a = -Math.PI / 2 + dir * t;
    d += (i ? 'L' : 'M') + f2(cx + r * Math.cos(a)) + ' ' + f2(cy + r * Math.sin(a));
  }
  return d;
}

const volutes = [{cx: 16, d: spiral(16, 14.5, 10, 2, 2.25, -1)}, {cx: 84, d: spiral(84, 14.5, 10, 2, 2.25, 1)}];

// Eight front flutes, each a narrow trapezoid that widens slightly towards the foot.
const flutes = Array.from({length: 8}, (_, i) => {
  const gap = 3 * Math.PI / 180, a1 = -Math.PI / 2 + i * Math.PI / 8 + gap, a2 = -Math.PI / 2 + (i + 1) * Math.PI / 8 - gap;
  const x = (r: number, a: number) => f2(50 + r * Math.sin(a));
  return `${x(27, a1)},0.5 ${x(27, a2)},0.5 ${x(30, a2)},99.5 ${x(30, a1)},99.5`;
});

const mix = (gold: number, base = 'var(--color-cream-dark)') => `color-mix(in srgb, var(--color-gold-deep) ${gold}%, ${base})`;
const line = {vectorEffect: 'non-scaling-stroke'} as const;

export function IonicColumn({side}: {side: 'start' | 'end'}) {
  const id = useId().replace(/[^\w-]/g, '');
  const cyl = `${id}cyl`, block = `${id}block`, flute = `${id}flute`, ball = `${id}ball`;
  return <span className={`ionic-column ionic-column-${side}`} aria-hidden="true">
    <svg className="ionic-capital" viewBox="0 0 100 26">
      <defs>
        <linearGradient id={cyl}>
          <stop offset="0" style={{stopColor: mix(46)}}/><stop offset=".1" style={{stopColor: mix(20)}}/>
          <stop offset=".3" style={{stopColor: 'var(--color-cream)'}}/><stop offset=".42" style={{stopColor: 'var(--color-cream)'}}/>
          <stop offset=".66" style={{stopColor: 'var(--color-cream-dark)'}}/><stop offset=".88" style={{stopColor: mix(26)}}/>
          <stop offset="1" style={{stopColor: mix(48)}}/>
        </linearGradient>
        <linearGradient id={block}>
          <stop offset="0" style={{stopColor: mix(28)}}/><stop offset=".1" style={{stopColor: 'var(--color-cream-dark)'}}/>
          <stop offset=".45" style={{stopColor: 'var(--color-cream)'}}/><stop offset=".85" style={{stopColor: 'var(--color-cream-dark)'}}/>
          <stop offset="1" style={{stopColor: mix(32)}}/>
        </linearGradient>
        <linearGradient id={flute}>
          <stop offset="0" style={{stopColor: 'var(--color-gold-deep)', stopOpacity: .42}}/><stop offset=".45" style={{stopColor: 'var(--color-gold-deep)', stopOpacity: .1}}/>
          <stop offset=".8" style={{stopColor: 'var(--color-cream)', stopOpacity: 0}}/><stop offset="1" style={{stopColor: 'var(--color-cream)', stopOpacity: .75}}/>
        </linearGradient>
        <radialGradient id={ball} cx=".38" cy=".34" r=".7">
          <stop offset="0" style={{stopColor: 'var(--color-cream)'}}/><stop offset=".55" style={{stopColor: 'var(--color-cream-dark)'}}/>
          <stop offset="1" style={{stopColor: mix(42)}}/>
        </radialGradient>
      </defs>
      <rect style={line} x="23" y="21" width="54" height="5" fill={`url(#${cyl})`}/>
      <rect style={line} x="21" y="18.5" width="58" height="2.6" rx="1.3" fill={`url(#${cyl})`}/>
      <path style={line} d="M26 8.5Q50 11.5 74 8.5L72 18.5H28Z" fill={`url(#${cyl})`}/>
      <path style={line} d="M16 4.5H84V6.5Q50 10 16 6.5Z" fill={`url(#${cyl})`}/>
      {volutes.map(v => <g key={v.cx}><circle style={line} cx={v.cx} cy="14.5" r="10" fill={`url(#${ball})`}/><path style={line} d={v.d}/></g>)}
      <rect style={line} x="4" y=".75" width="92" height="3.75" fill={`url(#${cyl})`}/>
    </svg>
    <svg className="ionic-shaft" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polygon points="23,0 77,0 80,100 20,100" fill={`url(#${cyl})`} stroke="none"/>
      {flutes.map(points => <polygon key={points} style={line} points={points} fill={`url(#${flute})`} strokeOpacity=".35"/>)}
      <path style={line} d="M23 0L20 100M77 0L80 100"/>
    </svg>
    <svg className="ionic-base" viewBox="0 0 100 16">
      <rect style={line} x="18.5" y="0" width="63" height="1.6" fill={`url(#${cyl})`}/>
      <rect style={line} x="13" y="1.6" width="74" height="6" rx="3" fill={`url(#${cyl})`}/>
      <rect style={line} x="7" y="7.6" width="86" height="8.4" fill={`url(#${block})`}/>
    </svg>
  </span>;
}
