'use client';
import {useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode} from 'react';
import {createStageCurtain, type StageCurtain, type StageImage} from './stage-curtain';

/**
 * Karşılama, ana sayfanın her tam yüklenişinde (ilk giriş, yenileme) bir kez oynar. Site içinde gezinip ana sayfaya
 * dönüldüğünde modül bellekte kaldığı için yeniden oynamaz; sahne açık gelir.
 */
let introPlayed = false;
/** İçeriğin belirmesi bittiğinde (globals.css'teki gecikmelerle uyumlu) sahne "open" durumuna geçer. */
const INTRO_MS = 3850;

/*
 * Tam sayfa yüklemede, ilk boyamadan önce çalışır. Sahnenin sayfadaki başlangıç yüksekliğini (--hero-top) yazar;
 * CSS bununla sahneyi ilk ekrana sığdırır. Kullanıcı azaltılmış hareket istiyorsa içerik hiç gizlenmeden açık
 * sahneyle gelir. İstemci içi gezinmede betikler çalışmaz; orada ikisini de aşağıdaki useLayoutEffect yapar.
 */
const BEFORE_PAINT = 'try{var s=document.currentScript.parentElement;s.style.setProperty("--hero-top",Math.round(s.getBoundingClientRect().top+scrollY)+"px");if(matchMedia("(prefers-reduced-motion: reduce)").matches)s.dataset.state="open"}catch(e){}';
const WITHOUT_SCRIPT = '.home-hero .hero-copy>*{opacity:1!important;animation:none!important}.home-hero .hero-drape{display:none!important}';

/** Işıkta süzülen toz zerreleri: konum (%), süre ve gecikme (sn), yatay kayma ve boyut (px). */
const MOTES = [
  [38, 34, 9, 0, 18, 3], [46, 58, 11, 1.4, -12, 2], [55, 42, 10, 2.6, 22, 3], [62, 66, 12, 0.8, -18, 2],
  [31, 70, 13, 3.4, 10, 2], [50, 24, 8, 4.2, -8, 3], [68, 30, 11, 5, 14, 2], [42, 80, 10, 6.1, -16, 3]
] as const;

/**
 * Ana sayfanın karşılama sahnesi. Perde ve ışık WebGL ile çizilir (stage-curtain.ts); içerik (children) sunucuda
 * üretilir ve perde açılınca belirir. WebGL yoksa ya da betik çalışmazsa içerik sade bir zeminde doğrudan görünür.
 */
export function HeroStage({image, skipLabel, children}: {image?: StageImage; skipLabel: string; children: ReactNode}) {
  const root = useRef<HTMLElement>(null), cloth = useRef<HTMLCanvasElement>(null), light = useRef<HTMLCanvasElement>(null), valance = useRef<HTMLDivElement>(null);
  const skip = useRef<() => void>(() => {});
  const imageSrc = image?.src, focusX = image?.focusX, focusY = image?.focusY;

  useLayoutEffect(() => {
    const stage = root.current;
    if (!stage) return;
    if (stage.dataset.state === 'closed' && (introPlayed || matchMedia('(prefers-reduced-motion: reduce)').matches)) stage.dataset.state = 'open';
    // Başlık şeritlerinin yüksekliği ekran genişliğiyle değişir, bazıları (özel gün hatırlatıcısı) sayfa açıldıktan sonra gelir;
    // sahnenin üst kenarı sayfanın boyu her değiştiğinde yeniden ölçülür. Aynı değer yeniden yazılınca bir şey değişmez, döngü olmaz.
    const measure = () => stage.style.setProperty('--hero-top', `${Math.round(stage.getBoundingClientRect().top + window.scrollY)}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  useEffect(() => {
    const stage = root.current;
    if (!stage || !cloth.current || !light.current || !valance.current) return;
    const canvases = {cloth: cloth.current, light: light.current, valance: valance.current};
    const listeners = new AbortController();
    let timer = 0;
    const open = () => { window.clearTimeout(timer); stage.dataset.state = 'open'; };
    const plain = () => { stage.dataset.stage = 'plain'; open(); };   // perdesiz, sade zemin

    let curtain: StageCurtain | null = null;
    try {
      curtain = createStageCurtain({
        root: stage, ...canvases,
        image: imageSrc ? {src: imageSrc, focusX, focusY} : undefined,
        onReady: () => { stage.dataset.ready = ''; },
        onLost: plain
      });
    } catch { /* aşağıda sade zemine düşer */ }
    if (!curtain) { plain(); return; }
    const made = curtain;
    delete stage.dataset.stage;

    // Betik çok geç geldiyse içerik zaten görünür hâle gelmiştir (CSS emniyeti); üzerine perde kapatılmaz.
    const first = stage.querySelector('.hero-copy > *');
    const revealed = first !== null && Number(getComputedStyle(first).opacity) > 0.5;
    // Sahne ekranda değilse (sayfa ortadayken yenilendi, tarayıcı kaydırmayı geri getirdi) açılış kimseye
    // görünmez; görünmeyen sahnede çizim de durur. Perde kapalı kalıp geri dönüldüğünde yazının önünde hızla
    // açılmaya zorlanınca kumaş sıçrar ve bükülür; bu yüzden o anda perde doğrudan açık hâliyle kurulur.
    const offscreen = () => {const box = stage.getBoundingClientRect(); return box.bottom <= 0 || box.top >= window.innerHeight;};
    const settle = () => { open(); if (document.hidden || offscreen()) made.showOpen(); else made.finish(); };
    if (stage.dataset.state === 'open' || revealed || offscreen()) { open(); made.showOpen(); }
    else {
      introPlayed = true;
      made.play();
      stage.dataset.state = 'play';
      // Sayfa arka planda bir sekmede açıldıysa kumaş benzetimi beklemiştir (çizim sekme görünmezken durur) ama
      // içerik zamanında belirir; perde kapalı kalıp sonradan yazının önünde açılmasın diye açık hâle getirilir.
      // Kaydırma geri yüklemesi açılış başladıktan sonra da gelebilir; sahne o sırada ekrandan çıkmışsa perde
      // yine doğrudan açılır.
      timer = window.setTimeout(settle, INTRO_MS);
      skip.current = () => { if (stage.dataset.state !== 'play') return; settle(); };
      // Kaydırmak ya da bir tuşa basmak beklemeyi keser; perde hızla açılır.
      const {signal} = listeners, hurry = () => skip.current();
      window.addEventListener('keydown', hurry, {signal});
      window.addEventListener('wheel', hurry, {signal, passive: true});
      window.addEventListener('touchmove', hurry, {signal, passive: true});
      window.addEventListener('scroll', () => { if (offscreen()) skip.current(); }, {signal, passive: true});
    }

    return () => { window.clearTimeout(timer); listeners.abort(); skip.current = () => {}; made.destroy(); delete stage.dataset.ready; };
  }, [imageSrc, focusX, focusY]);

  return <section ref={root} className="home-hero" data-state="closed" suppressHydrationWarning>
    <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{__html: BEFORE_PAINT}}/>
    <noscript><style>{WITHOUT_SCRIPT}</style></noscript>
    <div className="hero-stage" aria-hidden="true">
      <canvas ref={light} className="hero-light"/>
      {MOTES.map(([x, y, seconds, delay, drift, size]) => <span key={`${x}-${y}`} className="hero-mote" style={{'--x': `${x}%`, '--y': `${y}%`, '--t': `${seconds}s`, '--d': `${delay}s`, '--dx': `${drift}px`, '--s': `${size}px`} as CSSProperties}/>)}
    </div>
    {children}
    <div className="hero-drape" aria-hidden="true"/>
    <canvas ref={cloth} className="hero-cloth" aria-hidden="true"/>
    <div ref={valance} className="hero-valance-measure" aria-hidden="true"/>
    <div className="hero-rail" aria-hidden="true"/>
    <button type="button" className="hero-skip" onClick={() => skip.current()}>{skipLabel}</button>
  </section>;
}
