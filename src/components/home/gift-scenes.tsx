'use client';

import {useEffect, useRef, useState, type PointerEvent, type ReactNode} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {categoryHref} from '@/lib/collection-pages';
import {Icon} from '@/components/ui';

/**
 * Thin gold line drawings of the Trésor box character, one scene per special day. The home page story section
 * shows them one at a time: each scene draws itself in, rests, then hands over to the next. Every scene links
 * to its own category page, so the links stay in the page for search engines even while a scene is hidden.
 */

type Arm = string;
type CharacterProps = {x: number; y?: number; s?: number; flip?: boolean; arms?: [Arm, Arm]; legs?: string; hat?: ReactNode; extra?: ReactNode};

const restingArms: [Arm, Arm] = ['M-25 -56q-10 8-13 22', 'M25 -56q10 8 13 22'];
const standingLegs = 'M-9 -30v26h-6M9 -30v26h6';

/** The Trésor box: a lidded gift box with a bow, a face and thin arms and legs. Its feet stand on (x, y). */
function Character({x, y = 240, s = 1, flip, arms = restingArms, legs = standingLegs, hat, extra}: CharacterProps) {
  return <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d={legs}/>
    <path d={arms[0] + arms[1]}/>
    {arms.map(arm => {
      const [x, y, , , dx, dy] = arm.match(/-?\d*\.?\d+/g)!.map(Number);
      return <circle key={arm} cx={x + dx} cy={y + dy} r="2.6" className="scene-solid"/>;
    })}
    <rect x="-25" y="-72" width="50" height="42" rx="4" className="scene-solid"/>
    <rect x="-28" y="-82" width="56" height="12" rx="2.5" className="scene-solid"/>
    <path d="M0 -82v12M-25 -40h50" className="scene-soft"/>
    {hat ?? <path d="M0 -82c-6-10-18-12-16-3 1 4 10 4 16 3Zm0 0c6-10 18-12 16-3-1 4-10 4-16 3Z"/>}
    <circle cx="-9" cy="-57" r="1.9" className="scene-fill"/>
    <circle cx="9" cy="-57" r="1.9" className="scene-fill"/>
    <path d="M-5 -50q5 4.5 10 0"/>
    <circle cx="-15.5" cy="-50" r="2.8" className="scene-blush"/>
    <circle cx="15.5" cy="-50" r="2.8" className="scene-blush"/>
    {extra}
  </g>;
}

/** A four-pointed sparkle, the same ✦ the site uses between headings. */
const spark = (x: number, y: number, r = 6) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const heart = (x: number, y: number) => `M${x} ${y + 9}s-11-6.5-11-14a5.6 5.6 0 0 1 11-2 5.6 5.6 0 0 1 11 2c0 7.5-11 14-11 14Z`;
const flower = (x: number, y: number, r = 5) => <g>
  {[0, 72, 144, 216, 288].map(a => <circle key={a} cx={x + Math.sin(a * Math.PI / 180) * r} cy={y - Math.cos(a * Math.PI / 180) * r} r={r * .75}/>)}
  <circle cx={x} cy={y} r={r * .45} className="scene-fill"/>
</g>;
const snow = (x: number, y: number, r = 5) => `M${x} ${y - r}v${2 * r}M${x - r * .87} ${y - r / 2}l${r * 1.73} ${r}M${x - r * .87} ${y + r / 2}l${r * 1.73} ${-r}`;
const ground = <path d="M28 240h304" className="scene-soft"/>;

type Scene = {id: string; category: string | null; art: ReactNode};

const scenes: Scene[] = [
  {id: 'birthday', category: 'dogum-gunu', art: <>
    {ground}
    <ellipse cx="62" cy="72" rx="17" ry="21"/><path d="M59 93h6l-3 4ZM62 97c4 22-6 40 14 61"/>
    <ellipse cx="96" cy="50" rx="15" ry="19"/><path d="M93 69h6l-3 4ZM96 73c-8 30 2 55-18 85"/>
    <path d="M55 64a9 11 0 0 1 6-8M90 43a8 10 0 0 1 5-7" className="scene-soft"/>
    <Character x={120} arms={['M-25 -56q-14-8-20-26', 'M25 -56q12-6 16-22']} hat={<g><path d="M-12 -84 4 -116 12 -84"/><path d="M-6 -96l13 3M-9 -90l18 3" className="scene-soft"/><circle cx="4" cy="-119" r="3.5" className="scene-fill"/></g>}/>
    <path d="M196 240h108"/>
    <rect x="208" y="196" width="84" height="44" rx="3"/>
    <rect x="222" y="162" width="56" height="34" rx="3"/>
    <path d="M222 170q7 8 14 0t14 0 14 0 14 0M208 205q7 8 14 0t14 0 14 0 14 0 14 0 14 0" className="scene-soft"/>
    <path d="M236 162v-18M250 162v-18M264 162v-18"/>
    <path d="M236 140c-4-4-2-8 0-11 2 3 4 7 0 11ZM250 140c-4-4-2-8 0-11 2 3 4 7 0 11ZM264 140c-4-4-2-8 0-11 2 3 4 7 0 11Z" className="scene-fill"/>
    <path d={`${spark(170, 60, 7)}${spark(300, 108, 6)}${spark(318, 60, 4)}`}/>
    <path d="M160 110l4 3M200 90l-3 5M290 160l5-2M180 140h5M140 40l3 4" className="scene-soft"/>
  </>},
  {id: 'valentines', category: 'sevgiliye-ozel', art: <>
    {ground}
    <path d="M180 112s-26-15-26-32a13 13 0 0 1 26-5 13 13 0 0 1 26 5c0 17-26 32-26 32Z"/>
    <path d="M166 72a8 8 0 0 1 6-6" className="scene-soft"/>
    <path d="M176 112h8l-4 4ZM180 116c-2 18-10 30-19 42"/>
    <Character x={115} arms={['M-25 -56q-10 8-13 22', 'M25 -56q14-10 21-26']}/>
    <Character x={250} s={.92} flip arms={['M-25 -56q-10 8-13 22', 'M25 -56q18-4 33 4']} extra={<g><path d="M49 -70c-4-12 4-18 9-12 5-6 13 0 9 12-3 7-9 9-9 9s-6-2-9-9Z"/><path d="M58 -61v18M58 -50c4-3 8-3 10 0" className="scene-soft"/></g>}/>
    <path d={`${heart(78, 66)}${heart(292, 92)}`} className="scene-soft"/>
    <path d={`${spark(120, 40, 5)}${spark(250, 44, 7)}${spark(320, 150, 4)}`}/>
  </>},
  {id: 'mothers', category: 'anneler-gunu', art: <>
    {ground}
    <Character x={130} arms={['M-25 -56q-10 8-13 22', 'M25 -56q20 2 34-2']}/>
    <path d="M170 150l46-8-14 58Z"/>
    <path d="M174 160l36-6M180 172l30-5" className="scene-soft"/>
    <path d="M196 184c-8 6-16 4-16 4s6-8 16-4Zm0 0c8 6 16 4 16 4s-6-8-16-4Z"/>
    {flower(178, 132, 6)}{flower(200, 122, 7)}{flower(218, 138, 5.5)}{flower(190, 108, 5)}
    <path d="M168 130c-10-2-16 4-16 4 8 4 14 2 16-4ZM226 120c8-6 16-2 16-2-6 7-12 7-16 2Z"/>
    <path d="M270 240l-6-38h44l-6 38Z"/><path d="M262 202h48" className="scene-soft"/>
    <path d="M276 202c-2-30 4-50 4-66M286 202c0-26 2-40 8-58M296 202c2-20-2-32-8-46"/>
    <path d="M280 136c-6-4-8-12-6-18 4 2 6 4 6 8 0-4 2-6 6-8 2 6 0 14-6 18ZM294 144c-6-4-8-12-6-18 4 2 6 4 6 8 0-4 2-6 6-8 2 6 0 14-6 18ZM288 156c-6-2-10-10-8-16 4 2 6 5 6 8 1-3 3-5 7-6 1 6-1 12-5 14Z"/>
    <path d="M280 180c-10-6-14-2-14-2 4 6 10 6 14 2ZM294 176c10-8 14-2 14-2-4 6-10 6-14 2Z" className="scene-soft"/>
    <path d={`${heart(150, 52)}${heart(240, 60)}`} className="scene-soft"/>
    <path d={`${spark(60, 90, 6)}${spark(320, 80, 5)}`}/>
  </>},
  {id: 'teachers', category: 'ogretmenler-gunu', art: <>
    {ground}
    <path d="M190 240l14-70M290 240l-14-70M240 170v70" className="scene-soft"/>
    <rect x="180" y="86" width="120" height="84" rx="3"/>
    <rect x="187" y="93" width="106" height="70" rx="1.5" className="scene-soft"/>
    <path d="M198 112q8-8 16 0t16 0M198 128h40M198 142q10-6 20 0t20 0"/>
    <path d="M268 140s-12-7-12-15a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 15-12 15Z" className="scene-fill-soft"/>
        <Character x={132} arms={['M-25 -56q-10 8-13 22', 'M25 -56q14-6 22-14']} extra={<path d="M47 -70l38-30" />}/>
    <rect x="34" y="222" width="62" height="18" rx="2"/><rect x="40" y="204" width="54" height="18" rx="2"/><rect x="36" y="188" width="58" height="16" rx="2"/>
    <path d="M46 222v18M84 204v18M44 188v16" className="scene-soft"/>
    <path d="M66 188c-12 2-14-14-6-20 3-2 6-1 6 1 0-2 3-3 6-1 8 6 6 22-6 20Z"/>
    <path d="M66 168c0-4 2-7 4-8M67 166c4-5 9-4 10-2-3 3-7 3-10 2Z"/>
    <path d={`${spark(150, 60, 6)}${spark(320, 70, 5)}${spark(60, 140, 4)}`}/>
  </>},
  {id: 'newYear', category: 'yilbasi', art: <>
    {ground}
    <path d="M246 74l-30 44h14l-26 36h16l-26 38h104l-26-38h16l-26-36h14Z"/>
    <path d="M238 192v48h16v-48"/>
    <path d="M222 132q24 12 46-4M210 172q36 14 72-6" className="scene-soft"/>
    <circle cx="234" cy="138" r="3.5" className="scene-fill"/><circle cx="262" cy="130" r="3" className="scene-fill"/><circle cx="226" cy="180" r="3.5" className="scene-fill"/><circle cx="254" cy="178" r="3" className="scene-fill"/><circle cx="276" cy="168" r="3.5" className="scene-fill"/>
    <path d={spark(246, 62, 10)} className="scene-fill"/>
    <rect x="276" y="216" width="30" height="24" rx="2"/><path d="M291 216v24M276 226h30M291 216c-6-8-12-6-10-2 2 3 10 2 10 2Zm0 0c6-8 12-6 10-2-2 3-10 2-10 2Z"/>
    <rect x="190" y="222" width="22" height="18" rx="2"/><path d="M201 222v18M190 230h22"/>
    <Character x={118} arms={['M-25 -56q-10 8-13 22', 'M25 -56q16-10 18-30']} extra={<path d="M-26 -70h52M12 -70l8 22 8-2-6-20M17 -56l8-2M19 -50l8-2" className="scene-soft"/>}/>
    <path d={`${snow(60, 60)}${snow(110, 30, 4)}${snow(170, 80, 6)}${snow(320, 50, 5)}${snow(330, 130, 4)}${snow(40, 150, 4)}${snow(180, 30, 3)}`} className="scene-soft"/>
  </>},
  {id: 'graduation', category: 'mezuniyet', art: <>
    {ground}
    <path d="M110 230c-26-20-34-60-18-96M250 230c26-20 34-60 18-96" className="scene-soft"/>
    {[[100, 210, -40], [92, 186, -30], [88, 162, -16], [90, 140, 0], [260, 210, 40], [268, 186, 30], [272, 162, 16], [270, 140, 0]].map(([x, y, r]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4" ry="9" transform={`rotate(${r} ${x} ${y})`}/>)}
    <Character x={180} arms={['M-25 -56q-14-10-20-30', 'M25 -56q14 2 24 15']} hat={<g><path d="M-32 -92 0 -104 32 -92 0 -80Z"/><path d="M-17 -88v8q17 7 34 0v-8"/><path d="M0 -92l22 5v16" /><path d="M20 -71h4l1 7h-6Z" className="scene-fill"/></g>} extra={<g><rect x="34" y="-46" width="30" height="10" rx="5" transform="rotate(-20 49 -41)"/><path d="M46 -48l4 12" className="scene-soft"/></g>}/>
    <path d="M92 62 110 55 128 62 110 69ZM244 48l14-6 14 6-14 6Z" className="scene-soft"/>
    <path d={`${spark(180, 40, 7)}${spark(60, 100, 5)}${spark(310, 94, 6)}${spark(150, 70, 3.5)}${spark(214, 66, 3.5)}`}/>
  </>},
  {id: 'baby', category: 'hos-geldin-bebek', art: <>
    {ground}
    <path d="M300 38a26 26 0 1 0 18 44 22 22 0 1 1-18-44Z"/>
    <path d={`${spark(250, 50, 5)}${spark(200, 34, 4)}${spark(60, 50, 6)}${spark(110, 80, 3.5)}`}/>
    <path d="M190 172h96a48 44 0 0 1-96 0Z"/>
    <path d="M190 172a48 48 0 0 1 48-48v48Z"/>
    <path d="M214 134v38M200 148l38 4" className="scene-soft"/>
    <path d="M206 210l-8 16M270 210l8 16" className="scene-soft"/>
    <circle cx="196" cy="228" r="11"/><circle cx="280" cy="228" r="11"/><circle cx="196" cy="228" r="2.5" className="scene-fill"/><circle cx="280" cy="228" r="2.5" className="scene-fill"/>
    <path d="M190 176l-18-18h-8"/>
    <path d="M250 172c0-10 8-16 16-12" className="scene-soft"/>
    <Character x={112} arms={['M-25 -56q-10 8-13 22', 'M25 -56q18-8 27-26']}/>
    <path d="M296 124v20M296 144a6 6 0 1 0 .1 0" className="scene-soft"/>
    <path d={heart(264, 100)} className="scene-soft"/>
  </>},
  {id: 'delivery', category: null, art: <>
    <path d="M26 58c4-6 12-6 16-1 4-5 12-5 15 1h30M110 40c4-5 11-5 14 0 4-4 10-4 13 1h24M196 70c3-4 9-4 12 0 3-3 8-3 11 1h18" className="scene-soft"/>
    <path d="M16 150h328" className="scene-soft"/>
    <path d="M232 150V88l1.5-10 1.5 10V150M230 102h7M241 150V66l1.5-10 1.5 10V150M239 80h7M239 96h7M250 150V56l1.5-10 1.5 10V150M248 70h7M248 86h7M311 150V56l1.5-10 1.5 10V150M309 70h7M309 86h7M320 150V66l1.5-10 1.5 10V150M318 80h7M318 96h7M329 150V88l1.5-10 1.5 10V150M327 102h7" className="scene-soft"/>
    <path d="M260 150v-20h44v20M264 130v-3h36v3M266 127a16 16 0 0 1 32 0M256 130a7 7 0 0 1 14 0M294 130a7 7 0 0 1 14 0M282 111v-5M268 150v-8a3 3 0 0 1 6 0v8M279 150v-10a3 3 0 0 1 6 0v10M290 150v-8a3 3 0 0 1 6 0v8" className="scene-soft"/>
    <path d="M284 103a3.5 3.5 0 1 1-2.6-5.2 2.6 2.6 0 1 0 2.6 5.2Z" className="scene-soft"/>
    <path d="M200 150V76M200 78c7-3 13 3 20 0v13c-7 3-13-3-20 0Z" className="scene-soft"/>
    <path d="M209.5 82.8a3 3 0 1 0 0 3.5 2.4 2.4 0 1 1 0-3.5Z" className="scene-soft"/>
    <path d="M214.60 82.45L215.10 83.86L216.60 83.90L215.41 84.81L215.83 86.25L214.60 85.40L213.37 86.25L213.79 84.81L212.60 83.90L214.10 83.86Z" className="scene-soft"/>
    <path d="M176 150c-1-7 8-9 10-4 2-6 11-4 9 4M208 150c-1-6 8-8 10-3 2-4 7-3 6 3M336 150c-1-6 6-8 8-3" className="scene-soft"/>
    <path d="M16 164h328M16 170h328M16 200h328M16 200a40 40 0 0 1 70 0M102 200a40 40 0 0 1 70 0M188 200a40 40 0 0 1 70 0M274 200a40 40 0 0 1 70 0" />
    <path d="M20 200a36 36 0 0 1 62 0M106 200a36 36 0 0 1 62 0M192 200a36 36 0 0 1 62 0M278 200a36 36 0 0 1 62 0" className="scene-soft"/>
    <path d="M40 212h24M90 218q6-3 12 0t12 0M160 212h30M220 220q6-3 12 0t12 0M286 212h28M60 228h30M140 230q6-3 12 0t12 0M250 236h34M30 244h20M190 246h28" className="scene-faint"/>
    <g transform="translate(-24 -25.6) scale(.8)" strokeWidth="2">
    <rect x="58" y="142" width="40" height="34" rx="3" className="scene-solid"/>
    <path d="M78 142v34M58 158h40M78 142c-6-9-15-9-13-3 1 4 13 3 13 3Zm0 0c6-9 15-9 13-3-1 4-13 3-13 3Z"/>
    <path d="M62 180h40" className="scene-soft"/>
    <path d="M76 214c-4-20 8-32 28-32h44c6 0 8 4 6 10l-6 22Z" className="scene-solid"/>
    <path d="M108 181c4-7 34-7 40 0"/>
    <path d="M148 214h38"/>
    <path d="M186 214c6-18 8-36 8-56h10c0 22-4 42-10 56Z" className="scene-solid"/>
    <path d="M199 158l5-16M194 142h18"/>
    <path d="M204 170h3a5 5 0 0 1 0 10h-4"/>
    <path d="M196 216a16 16 0 0 1 32 0" className="scene-soft"/>
    <path d="M78 222h-12" className="scene-soft"/>
    <circle cx="96" cy="222" r="15" className="scene-solid"/><circle cx="212" cy="222" r="15" className="scene-solid"/><circle cx="96" cy="222" r="3" className="scene-fill"/><circle cx="212" cy="222" r="3" className="scene-fill"/>
    <Character x={128} y={205} s={.9} arms={['M-25 -56q8 14 22 20', 'M25 -56q28-14 50-14']} legs="M-9 -30l26 6 8 34h8M9 -30l22 4 10 34h8"/>
    </g>
    <path d={`${spark(176, 44, 5)}${spark(330, 30, 4)}`}/>
  </>}
];

const pause = 4800;

export function GiftScenes() {
  const t = useTranslations('Home.scenes');
  const locale = useLocale();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const swipe = useRef<{id: number; x: number; y: number; axis: 'pending' | 'x' | 'y'} | null>(null);
  const swiped = useRef(false);

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) { swipe.current = null; setInteracting(false); return; }
    swiped.current = false;
    swipe.current = {id: event.pointerId, x: event.clientX, y: event.clientY, axis: 'pending'};
    setInteracting(true);
  }
  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (start.axis === 'pending' && Math.hypot(dx, dy) > 8) {
      start.axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'x' : 'y';
      // Touch starts with implicit capture on the SVG child. Its lost-capture event
      // bubbles when capture moves here; only loss on the stage ends the gesture.
      if (start.axis === 'x') event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (start.axis === 'x') swiped.current = true;
  }
  function finishSwipe(event: PointerEvent<HTMLDivElement>) {
    const start = swipe.current;
    swipe.current = null;
    setInteracting(false);
    if (!start || start.id !== event.pointerId || start.axis !== 'x') return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) >= 40) setActive(index => (index + (dx < 0 ? 1 : -1) + scenes.length) % scenes.length);
  }
  function cancelSwipe() { swipe.current = null; setInteracting(false); }

  // Lines draw in only once the script runs: until then (and with reduced motion) every scene is fully drawn.
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    element.querySelectorAll('svg path, svg rect, svg circle, svg ellipse').forEach(shape => shape.setAttribute('pathLength', '1'));
    element.dataset.ready = '';
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: .35});
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !visible || interacting || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setTimeout(() => setActive(index => (index + 1) % scenes.length), pause);
    return () => window.clearTimeout(timer);
  }, [active, playing, visible, interacting]);

  return <div className="gift-scenes" ref={root} onPointerEnter={event => {if (event.pointerType === 'mouse') setPlaying(false);}} onPointerLeave={event => {if (event.pointerType === 'mouse') setPlaying(true);}} onFocus={() => setPlaying(false)} onBlur={() => setPlaying(true)}>
    <div className="gift-scenes-stage" onPointerDown={startSwipe} onPointerMove={moveSwipe} onPointerUp={finishSwipe} onPointerCancel={cancelSwipe} onLostPointerCapture={event => {if (event.target === event.currentTarget) cancelSwipe();}} onPointerLeave={event => {if (event.pointerType === 'mouse' && !event.currentTarget.hasPointerCapture(event.pointerId)) cancelSwipe();}} onDragStart={event => event.preventDefault()} onClickCapture={event => {if (swiped.current && event.detail !== 0) {event.preventDefault(); event.stopPropagation(); swiped.current = false;}}}>
      {scenes.map((scene, index) => <figure key={scene.id} className="gift-scene" data-active={index === active || undefined} data-visible={visible || undefined} aria-hidden={index !== active}>
        <svg viewBox="16 22 328 236" role="img" aria-label={t(`${scene.id}.alt`)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{scene.art}</svg>
        <figcaption>
          <Link href={scene.category ? categoryHref(scene.category, locale) : '/koleksiyonlar'} tabIndex={index === active ? undefined : -1}>{t(`${scene.id}.title`)}<Icon name="arrow"/></Link>
        </figcaption>
      </figure>)}
    </div>
    <div className="gift-scenes-dots" role="group" aria-label={t('choose')}>
      {scenes.map((scene, index) => <button key={scene.id} type="button" aria-label={t(`${scene.id}.title`)} aria-pressed={index === active} onClick={() => setActive(index)}/>)}
    </div>
  </div>;
}
