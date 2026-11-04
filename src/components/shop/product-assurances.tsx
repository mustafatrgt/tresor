'use client';
import {useTranslations} from 'next-intl';

function CourierArtwork(){
 return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork"><g strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
  <ellipse className="assurance-ground-shadow" cx="182" cy="225" rx="132" ry="8"/>
  <g className="assurance-speed-trail">
   <path className="assurance-speed-glow" d="M12 178c34-12 65-10 111-4v17c-46-8-78-9-111-3Z"/>
   <path className="assurance-line assurance-speed-streak assurance-speed-streak-one" d="M9 170h48M20 183h43M8 196h39"/>
   <path className="assurance-line assurance-speed-streak assurance-speed-streak-two" d="M32 54h68M18 64h58M9 174h49"/>
   <path className="assurance-line assurance-speed-streak assurance-speed-streak-three" d="M18 211h35M34 222h36"/>
  </g>
  {[102,273].map(cx=><g key={cx} className="assurance-wheel-spin"><circle className="assurance-wheel" cx={cx} cy="198" r="29"/><circle className="assurance-line" cx={cx} cy="198" r="13"/><path className="assurance-line" d={`M${cx} 172v13M${cx} 211v13M${cx-26} 198h13M${cx+13} 198h13`}/></g>)}
  <path className="assurance-cream" d="M71 180c4-30 24-47 54-47h52l24 39h24c7-35 16-60 28-81h17l-12 41c27 6 45 25 48 48h-56c-5 18-19 27-37 27h-57c-4-25-17-39-41-39-21 0-35 9-44 12Z"/>
  <path className="assurance-detail-shadow" d="M154 195h62c10 0 18-6 23-15h11c-5 18-19 27-37 27h-57Z"/>
  <path className="assurance-line" d="m248 91-13-14h-20M267 91h13M126 154h42M188 182h28"/>
  <path className="assurance-gold" d="m153 93 28-24 31 24 22 28-16 14-29-27-12 29-30-5Z"/>
  <path className="assurance-cream" d="m176 129 28 13-21 39h-28l17-30-27-10Z"/>
  <path className="assurance-line" d="m211 108 24 13 11-17"/>
  <path className="assurance-gold" d="M177 59a24 24 0 0 1 48 0v12h-30l-18-12Z"/>
  <path className="assurance-cream" d="M192 59h34v10h-25Z"/>
  <path className="assurance-line" d="M207 72v8M142 138h-24"/>
  <path className="assurance-detail-shadow" d="m157 99 20-17 12 10-12 37-18-2Z"/>
  <g className="assurance-parcel-sway">
  <rect className="assurance-burgundy" x="18" y="76" width="132" height="88" rx="5"/>
  <path className="assurance-detail-highlight" d="M23 81h122v5H23Z"/>
  <path className="assurance-line" d="M18 96h132M84 77v19M70 67c-8-12 5-20 14 8 9-28 22-20 14-8L84 88Z"/>
  <rect className="assurance-logo-plate" x="23" y="102" width="122" height="48" rx="3"/>
  <svg x="26" y="109" width="116" height="34" viewBox="75 18 700 145" preserveAspectRatio="xMidYMid meet" className="assurance-parcel-logo"><image href="/images/logo.webp" width="852" height="371"/></svg>
  </g>
  <path className="assurance-star assurance-star-twinkle" d="m282 45 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>
 </g></svg>;
}
function CareArtwork(){
 const hand=<>
  <path className="assurance-cream" d="m85 220 10-36-16-38c-4-10 8-15 13-6l12 21-7-68c-1-11 12-13 14-2l7 47-1-63c0-11 13-12 14-1l4 63 6-50c1-10 14-9 13 2l-4 67 13-18c6-9 17-2 11 8l-27 44-8 38Z"/>
  <path className="assurance-detail-shadow" d="m103 172 12 12 6 26-20-3 3-23-9-16Z"/>
  <path className="assurance-line faint" d="m107 169 14 13 5 14M118 141l4 15M135 139v14M149 143l-3 14"/>
  <path className="assurance-burgundy" d="m81 215 57 17 6-20-57-17Z"/>
  <path className="assurance-line" d="m88 209 46 14"/>
 </>;
 return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork"><g strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
  <ellipse className="assurance-ground-shadow" cx="180" cy="228" rx="116" ry="7"/>
  <g className="assurance-gift-reveal">
  <rect className="assurance-gold" x="123" y="126" width="114" height="75" rx="3"/>
  <path className="assurance-detail-shadow" d="M126 188h108v10H126Z"/>
  <path className="assurance-cream" d="M117 111h126v23H117Z"/>
  <path className="assurance-burgundy" d="M170 111h20v90h-20Z"/>
  <path className="assurance-line" d="m180 111-21-10c-24-14-6-33 7-14l14 24 14-24c13-19 31 0 7 14Z"/>
  </g>
  <g transform="translate(-6 8) scale(.8)"><g className="assurance-hand-wave">{hand}</g></g><g transform="translate(366 8) scale(-.8 .8)"><g className="assurance-hand-wave">{hand}</g></g>
  <g className="assurance-shield-float">
  <path className="assurance-cream" d="m180 34 23 9v19c0 17-12 28-23 34-11-6-23-17-23-34V43Z"/>
  <path className="assurance-line" d="m169 63 8 8 15-19"/>
  </g>
  <path className="assurance-star assurance-star-twinkle" d="m275 75 3 10 10 3-10 3-3 10-3-10-10-3 10-3ZM84 48l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
 </g></svg>;
}
export function ProductAssurances(){
 const t=useTranslations('Assurances');
 return <section className="product-assurances" aria-label={t('title')}>
  <div className="assurance-grid">{['delivery','care'].map(kind=><article className={`assurance-card assurance-${kind}`} key={kind}><div className="assurance-visual"><div className="assurance-scene"><span className="assurance-halo" aria-hidden="true"/>{kind==='delivery'?<CourierArtwork/>:<CareArtwork/>}<span className="assurance-glint" aria-hidden="true"/></div></div><h3>{t(`${kind}Top`)}<span>{t(`${kind}Bottom`)}</span></h3></article>)}</div>
 </section>;
}
