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
  {[120,273].map(cx=><g key={cx} className="assurance-wheel-spin"><circle className="assurance-wheel" cx={cx} cy="198" r="29"/><circle className="assurance-line" cx={cx} cy="198" r="13"/><path className="assurance-line" d={`M${cx} 172v13M${cx} 211v13M${cx-26} 198h13M${cx+13} 198h13`}/></g>)}
  <path className="assurance-cream" d="M82 184c0-27 18-44 43-44h52l24 32h24c7-35 16-60 28-81h17l-12 41c27 6 45 25 48 48h-56c-5 18-19 27-37 27h-57l-1-9a35 35 0 0 0-70 0h-3Z"/>
  <path className="assurance-detail-shadow" d="M154 195h62c10 0 18-6 23-15h11c-5 18-19 27-37 27h-57Z"/>
  <path className="assurance-line" d="M126 154h42M188 182h28"/>
  <g className="assurance-steering">
   <path className="assurance-line" d="m246 137 13-39M239 101h28M248 99l-10-10"/>
   <rect className="assurance-burgundy" x="234" y="98" width="17" height="7" rx="3.5"/>
   <path className="assurance-gold" d="M255 84h17c8 0 13 5 13 12s-5 12-13 12h-17l4-12Z"/>
   <ellipse className="assurance-cream" cx="279" cy="96" rx="7" ry="11"/>
   <path className="assurance-line" d="M278 90v12"/>
   <path className="assurance-detail-highlight" d="m288 91 33-10v30l-33-10Z"/>
   <path className="assurance-line faint" d="M297 96h22M294 86l16-5M294 106l16 5"/>
   <path className="assurance-line" d="m260 84-6-14"/>
   <ellipse className="assurance-burgundy" cx="251" cy="65" rx="9" ry="6"/>
  </g>
  <g className="assurance-rider">
   {/* Far arm and leg sit behind the tailored jacket. */}
   <path className="assurance-burgundy" d="m178 129 31 13-9 32h-14l4-23-26-9Z"/>
   <path className="assurance-burgundy" d="M185 172h17l10 7v6h-30Z"/>
   <path className="assurance-gold" d="m195 83 18 10 16 15 15-15 8 7-21 24c-3 3-7 3-10 0l-25-20Z"/>
   <path className="assurance-cream" d="m243 94 7-6c3-2 6 0 5 3l-2 3 5 1c5 1 4 8-1 8h-10Z"/>
   {/* Jacket, collar and seam make the rider silhouette legible at small sizes. */}
   <path className="assurance-gold" d="M175 83c6-5 15-5 22-1l14 13-12 35h-42l4-29Z"/>
   <path className="assurance-burgundy" d="m181 82 8 9 8-9-4-7h-9Z"/>
   <path className="assurance-line" d="m188 94-7 28M166 122h29"/>
   <path className="assurance-cream" d="m160 129 35 4 20 15c3 2 4 6 2 9l-13 22h-16l12-23-30-9c-9-3-14-10-10-18Z"/>
   <path className="assurance-line faint" d="m171 139 34 13-11 22"/>
   <path className="assurance-burgundy" d="M187 176h18l12 7c4 2 4 8-1 8h-33v-8Z"/>
   <path className="assurance-line" d="M185 187h30M199 179l-3 4"/>
   {/* Near sleeve, cuff and gloved fingers are distinct from the handlebar. */}
   <path className="assurance-gold" d="M197 90c5-4 10-2 13 3l14 18 18-10 6 11-25 15c-4 2-8 1-11-2l-22-23Z"/>
   <path className="assurance-burgundy" d="m239 101 7-4 8 12-8 5Z"/>
   <path className="assurance-cream" d="m247 98 6-5c3-2 6 1 4 4l-1 2 8-1c7-1 9 7 3 9l-13 3Z"/>
   <path className="assurance-line faint" d="m257 102 8-1M257 106l7-1"/>
   {/* Helmet, face and transparent-looking visor. */}
   <path className="assurance-cream" d="M194 54h22v17l-6 8h-12l-7-10Z"/>
   <path className="assurance-burgundy" d="m211 64 9 5-6 4h-5Z"/>
   <path className="assurance-gold" d="M176 58c0-15 10-25 24-25s25 11 25 26v5h-30l-10 9-9-8Z"/>
   <path className="assurance-cream" d="M194 53h31v9h-31Z"/>
   <path className="assurance-line faint" d="M182 53c1-9 7-15 15-16M192 69l6 12h12"/>
  </g>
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
 const grip=<>
  {/* Curled fingers overlap the box edge; the palm supports its side. */}
  <path className="assurance-cream" d="M104 201l-4-16c-5-8-5-16-2-24l8-17c3-6 10-3 8 3l-3 11 13-6c7-3 11 5 5 8l-9 4 10-2c7-1 9 7 3 9l-12 3 11-1c7 0 7 8 1 9l-13 2c1 5-2 9-6 12l3 7Z"/>
  <path className="assurance-line faint" d="m110 164-4 13 5 9M120 164l-6 3M121 174l-7 2"/>
  <path className="assurance-burgundy" d="m99 197 22-3 4 18-23 3Z"/>
  <path className="assurance-line" d="m104 209 15-2"/>
 </>;
 const hand=<>
  {/* Palm faces the viewer; the thumb points inward toward the parcel. */}
  <path className="assurance-cream" d="M23 111v-15c-8-8-13-18-15-29L3 42c-2-9 8-12 11-3l8 23-6-45c-1-9 10-11 12-2l7 43-1-51c0-9 11-10 12-1l2 52 5-43c1-9 12-8 11 1l-4 55 11-14c6-8 15-1 10 7L65 92c-5 8-9 12-9 19Z"/>
  <path className="assurance-detail-shadow" d="M23 78c4 7 8 12 14 16v14H25V96c-5-6-9-12-11-19Z"/>
  <path className="assurance-line faint" d="M25 67c10-4 20-3 29 1M53 77c-9 3-13 10-13 18M35 58v10M48 58v10"/>
  <path className="assurance-burgundy" d="M19 106h41v18H19Z"/>
  <path className="assurance-line" d="M23 119h33"/>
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
  <g className="assurance-hands-gripping">{grip}<g transform="translate(360 0) scale(-1 1)">{grip}</g></g>
  <g className="assurance-hands-waving"><g transform="translate(62 69) scale(.9)"><g className="assurance-hand-wave">{hand}</g></g><g transform="translate(298 69) scale(-.9 .9)"><g className="assurance-hand-wave">{hand}</g></g></g>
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
