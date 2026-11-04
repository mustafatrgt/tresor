'use client';
import {useTranslations} from 'next-intl';

function CourierArtwork(){
 return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork"><g strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
  <path className="assurance-line faint" d="M44 206h272M38 158h38M47 144h42M54 130h26"/>
  {[102,273].map(cx=><g key={cx} className="assurance-wheel-spin"><circle className="assurance-wheel" cx={cx} cy="198" r="29"/><circle className="assurance-line" cx={cx} cy="198" r="13"/><path className="assurance-line" d={`M${cx} 172v13M${cx} 211v13M${cx-26} 198h13M${cx+13} 198h13`}/></g>)}
  <path className="assurance-cream" d="M71 180c4-30 24-47 54-47h52l24 39h24c7-35 16-60 28-81h17l-12 41c27 6 45 25 48 48h-56c-5 18-19 27-37 27h-57c-4-25-17-39-41-39-21 0-35 9-44 12Z"/>
  <path className="assurance-line" d="m248 91-13-14h-20M267 91h13M126 154h42M188 182h28"/>
  <path className="assurance-gold" d="m153 93 28-24 31 24 22 28-16 14-29-27-12 29-30-5Z"/>
  <path className="assurance-cream" d="m176 129 28 13-21 39h-28l17-30-27-10Z"/>
  <path className="assurance-line" d="m211 108 24 13 11-17"/>
  <path className="assurance-gold" d="M177 59a24 24 0 0 1 48 0v12h-30l-18-12Z"/>
  <path className="assurance-cream" d="M192 59h34v10h-25Z"/>
  <path className="assurance-line" d="M207 72v8M142 138h-24"/>
  <g className="assurance-parcel-sway">
  <path className="assurance-burgundy" d="M18 76h132v88H18Z"/>
  <path className="assurance-line" d="M18 96h132M84 77v19M70 67c-8-12 5-20 14 8 9-28 22-20 14-8L84 88Z"/>
  <rect className="assurance-logo-plate" x="23" y="102" width="122" height="48" rx="3"/>
  <svg x="26" y="109" width="116" height="34" viewBox="75 18 700 145" preserveAspectRatio="xMidYMid meet" className="assurance-parcel-logo"><image href="/images/logo.webp" width="852" height="371"/></svg>
  </g>
  <path className="assurance-star assurance-star-twinkle" d="m282 45 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>
 </g></svg>;
}
function CareArtwork(){
 const hand=<><path className="assurance-cream" d="m75 228 21-43-24-46c-7-12 7-20 14-9l14 23-11-64c-2-13 13-16 16-3l10 41-3-60c-1-13 14-14 16-1l5 60 6-52c2-13 17-11 16 2l-5 68 13-17c9-11 20-1 12 10l-25 43-9 43Z"/><path className="assurance-burgundy" d="m69 221 58 22 11-24-58-23Z"/><path className="assurance-line faint" d="m104 159 16 12 9 16"/></>;
 return <svg viewBox="0 0 360 250" aria-hidden="true" className="assurance-artwork"><g strokeLinecap="round" strokeLinejoin="round" strokeWidth="3">
  <path className="assurance-line faint" d="M45 233h270"/>
  <g className="assurance-gift-reveal">
  <path className="assurance-gold" d="M123 122h114v79H123Z"/><path className="assurance-cream" d="M117 111h126v23H117Z"/>
  <path className="assurance-burgundy" d="M170 111h20v90h-20Z"/>
  <path className="assurance-line" d="m180 111-21-10c-24-14-6-33 7-14l14 24 14-24c13-19 31 0 7 14Z"/>
  </g>
  <g transform="translate(-6 8) scale(.8)"><g className="assurance-hand-wave">{hand}</g></g><g transform="translate(366 8) scale(-.8 .8)"><g className="assurance-hand-wave">{hand}</g></g>
  <path className="assurance-cream" d="m180 34 23 9v19c0 17-12 28-23 34-11-6-23-17-23-34V43Z"/>
  <path className="assurance-line" d="m169 63 8 8 15-19"/>
  <path className="assurance-star assurance-star-twinkle" d="m275 75 3 10 10 3-10 3-3 10-3-10-10-3 10-3ZM84 48l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
 </g></svg>;
}
export function ProductAssurances(){
 const t=useTranslations('Assurances');
 return <section className="product-assurances" aria-label={t('title')}>
  <div className="assurance-grid">{['delivery','care'].map(kind=><article className={`assurance-card assurance-${kind}`} key={kind}><div className="assurance-visual"><div className="assurance-scene"><span className="assurance-halo" aria-hidden="true"/>{kind==='delivery'?<CourierArtwork/>:<CareArtwork/>}<span className="assurance-glint" aria-hidden="true"/></div></div><h3>{t(`${kind}Top`)}<span>{t(`${kind}Bottom`)}</span></h3></article>)}</div>
 </section>;
}
