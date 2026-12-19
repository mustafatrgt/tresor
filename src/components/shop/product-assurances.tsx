'use client';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {useTranslations} from 'next-intl';

/*
 * Thin gold line art, drawn in the same hand as the menu category icons.
 * Everything stays inside the arch: on phones the arch top becomes a full
 * semicircle (centre 180,180 · r 180 in viewBox units), so each drawing is
 * kept within r ≈ 160 of that centre.
 * `assurance-ink` fills a shape with the arch colour so lines behind it are
 * hidden, which keeps overlapping outlines clean without heavy fills.
 */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}c${r * .18} ${r * .62} ${r * .2} ${r * .64} ${r} ${r}c-${r * .8} ${r * .36} -${r * .82} ${r * .38} -${r} ${r}c-${r * .18} -${r * .62} -${r * .2} -${r * .64} -${r} -${r}c${r * .8} -${r * .36} ${r * .82} -${r * .38} ${r} -${r}Z`;

function CourierArtwork() {
  return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork">
    <g className="assurance-strokes">
      <path className="assurance-line faint assurance-road" d="M78 226h214"/>
      <g className="assurance-scooter">
        <g className="assurance-speed">
          <path className="assurance-line assurance-streak" d="M58 166h26M48 179h30M62 192h22"/>
        </g>
        <g className="assurance-ride">
        {/* Rear cowl wraps the back wheel; seat sits on top. */}
        <path className="assurance-ink" d="M98.5 186C98 162 116 148 144 148h56c10 0 14 8 12 20l-4 18h-56.5A30 30 0 0 0 98.5 186Z"/>
        <path className="assurance-line faint" d="M122 172c22-10 52-12 82-9"/>
        <path className="assurance-ink" d="M132 148c0-7 5-11 12-11h46c6 0 9 5 8 11Z"/>
        <path className="assurance-line" d="M156 190h80"/>
        {/* Courier: helmet, jacket, arm to the grip, leg down to the floorboard. */}
        <g className="assurance-rider">
          <path className="assurance-ink" d="M168 132c-2-24 4-46 18-56 8-4 18-2 22 6l-8 50Z"/>
          <path className="assurance-ink" d="M168 122h44c8 0 12 7 10 14l4 46h8c4 0 6 4 4 8h-22l-3-46h-45Z"/>
          <path className="assurance-ink" d="M198 80l23 19 16-14 5 6-19 19c-2 2-5 2-7 0l-20-16Z"/>
          <path className="assurance-line faint" d="M190 84l-4 30"/>
          <path className="assurance-line" d="M198 68v8"/>
          <path className="assurance-ink" d="M184 66c0-11 7-19 16-19s15 8 15 18v5h-12l-4 4h-15Z"/>
          <path className="assurance-ink" d="M201 57h14v9h-11Z"/>
        </g>
        {/* Leg shield, steering column, handlebar and lamp. */}
        <path className="assurance-ink" d="M236 190c2-32 6-60 12-86h16c2 28 6 48 12 66A30 30 0 0 0 248 189Z"/>
        <path className="assurance-line" d="M246 200a30 30 0 0 1 60 0"/>
        </g>
        {[125, 276].map(cx => <g key={cx} className="assurance-wheel">
          <circle className="assurance-ink" cx={cx} cy="200" r="24"/>
          <circle className="assurance-line faint" cx={cx} cy="200" r="7"/>
          <path className="assurance-line faint" d={`M${cx - 15} 200h8M${cx + 7} 200h8M${cx} 185v8M${cx} 207v8`}/>
        </g>)}
        <g className="assurance-ride">
        <path className="assurance-line" d="M256 104l-2-18M228 86h44"/>
        {/* Gloved fist closes over the grip, drawn above the bar. */}
        <path className="assurance-ink" d="M234 81h9a5 5 0 0 1 5 5v1a5 5 0 0 1-5 5h-9Z"/>
        <path className="assurance-line faint" d="M240 81v11"/>
        <path className="assurance-ink" d="M265 109h8a6 6 0 0 1 0 12h-7"/>
        <path className="assurance-line faint" d="M285 111l9-3M286 115h10M285 119l9 3"/>
        {/* Gift box on the rear rack, tied with a ribbon. */}
        <path className="assurance-line" d="M86 141h50M110 141l2 13"/>
        <rect className="assurance-ink" x="91" y="111" width="42" height="30" rx="1.5"/>
        <rect className="assurance-ink" x="87" y="101" width="50" height="10" rx="1.5"/>
        <path className="assurance-line" d="M112 101v40"/>
        <path className="assurance-ink" d="M112 101c-5-9-15-11-15-4 0 4 8 5 15 4Zm0 0c5-9 15-11 15-4 0 4-8 5-15 4Z"/>
        </g>
      </g>
      <path className="assurance-sparkle" d={sparkle(296, 72, 7)}/>
    </g>
  </svg>;
}

function CareArtwork() {
  return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork">
    <g className="assurance-strokes">
      <path className="assurance-line faint" d="M104 226h152"/>
      {/* Shield with a check: sealed, untouched packaging. */}
      <g className="assurance-shield">
        <path className="assurance-ink" d="M180 42l25 9v20c0 18-12 29-25 35-13-6-25-17-25-35V51Z"/>
        <path className="assurance-line" d="m169 72 8 8 15-17"/>
        <path className="assurance-line faint" d="M144 60l-9-4M216 60l9-4M146 80h-9M214 80h9"/>
      </g>
      {/* Gift box: lid, body and a single ribbon band with a bow. */}
      <g className="assurance-box">
        <rect className="assurance-ink" x="128" y="150" width="104" height="74" rx="2"/>
        <rect className="assurance-ink" x="120" y="132" width="120" height="20" rx="2"/>
        <path className="assurance-line" d="M172 132v92M188 132v92"/>
        <path className="assurance-line faint" d="M134 158h32M194 158h32"/>
        <path className="assurance-ink" d="M180 132c-9-17-31-21-30-8 1 8 15 9 30 8Zm0 0c9-17 31-21 30-8-1 8-15 9-30 8Z"/>
        <path className="assurance-line" d="m180 132-9 14M180 132l9 14"/>
        <circle className="assurance-ink" cx="180" cy="132" r="4"/>
      </g>
      <path className="assurance-sparkle" d={sparkle(98, 118, 9)}/>
      <path className="assurance-sparkle delayed" d={sparkle(264, 104, 6)}/>
      <path className="assurance-sparkle late" d={sparkle(252, 196, 4.5)}/>
    </g>
  </svg>;
}

type Motion = 'static' | 'armed' | 'in';

export function ProductAssurances() {
  const t = useTranslations('Assurances');
  const ref = useRef<HTMLElement>(null);
  const [motion, setMotion] = useState<Motion>('static');

  // Cards stay visible without JS; they are only hidden for the entrance
  // when the section is still below the fold and motion is allowed.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setMotion('armed');
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setMotion('in');
        observer.disconnect();
      }
    }, {threshold: .25});
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return <section ref={ref} className="product-assurances" data-motion={motion} aria-label={t('title')}>
    <div className="assurance-grid">{(['delivery', 'care'] as const).map((kind, index) =>
      <article className={`assurance-card assurance-${kind}`} key={kind} style={{'--assurance-index': index} as CSSProperties}>
        <div className="assurance-visual">
          <div className="assurance-window" aria-hidden="true"><span className="assurance-halo"/></div>
          {kind === 'delivery' ? <CourierArtwork/> : <CareArtwork/>}
        </div>
        <h3>{t(`${kind}Top`)}<span>{t(`${kind}Bottom`)}</span></h3>
      </article>)}
    </div>
  </section>;
}
