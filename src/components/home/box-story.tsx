'use client';
import {useEffect, useRef, useState} from 'react';
import Image from 'next/image';
import {useTranslations} from 'next-intl';
import type {BoxStoryScene} from './box-story-scene';

/** Bölümde gösterilen güncel kutular; modeller public/models/kutular altında (meshopt + webp, kapak canlandırmalı). */
const BOXES = ['dolce', 'kaleido', 'fiesta', 'votre-palais'] as const;
type Box = typeof BOXES[number];
const modelUrl = (box: Box) => `/models/kutular/${box}.glb`;
/** Her kutunun mağazadaki lezzetleri; fotoğrafları kaplardaki tatlıların üstüne sırayla gelir. */
const FLAVOURS: Record<Box, readonly string[]> = {
  dolce: ['pistachio', 'strawberry', 'darkChocolate', 'saltedCaramel', 'forestFruits', 'tiramisu'],
  kaleido: ['strawberry', 'pistachio', 'mango', 'darkChocolate', 'lemon', 'blueberry', 'saltedCaramel', 'vanilla'],
  fiesta: ['raspberry', 'pistachio', 'lemon', 'darkChocolate', 'strawberry', 'caramelHazelnut', 'tiramisu', 'crumble'],
  'votre-palais': ['strawberryCream', 'pistachio', 'darkChocolate', 'blueberry', 'tiramisu']
};
const flavourPhotos = (box: Box) => FLAVOURS[box].map(f => `/images/showcase/flavors/${box}-${f}.webp`);

/** Kutunun kendi ekseni etrafında, kaydırma boyunca döndüğü toplam açı (radyan). */
const SWEEP = 1.5;
/** Her kutunun kameraya döndüğü başlangıç açısı: kapağın açıldığı (Votre Palais'te mesaj kapağının olduğu) yüz önde. */
const FRONT: Record<Box, number> = {dolce: Math.PI - .35, kaleido: Math.PI - .35, fiesta: Math.PI - .35, 'votre-palais': -.35};
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/**
 * "Kutunun hikâyesi" görseli: güncel kutuların 3D modeli. Sayfa kaydırıldıkça kutu yavaşça döner ve kapağı açılır;
 * fareyle ya da parmakla yatay sürüklenerek çevrilir, alttaki altın noktalar kutular arasında geçiş yapar.
 * three.js ve model, bölüm ekrana yaklaşınca yüklenir; o zamana kadar (ve WebGL yoksa) durağan görsel görünür.
 * Azaltılmış hareket isteyenlerde kutu açık ve sabit durur, yalnızca sürükleyerek döner.
 */
export function BoxStory({poster}: {poster: string}) {
  const t = useTranslations('Home');
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BoxStoryScene | null>(null), ready = useRef<Promise<BoxStoryScene | null> | null>(null);
  const [box, setBox] = useState<Box>('dolce');
  const [state, setState] = useState<'idle' | 'loading' | 'shown' | 'failed'>('idle');
  const drag = useRef(0), current = useRef<Box>('dolce'), sync = useRef(() => {});

  useEffect(() => {
    const element = stage.current, surface = canvas.current;
    if (!element || !surface) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false, visible = false;

    // Kaydırma ilerlemesi: bölümün üstü ekranın altına değdiğinde 0, altı ekranın üstünden çıktığında 1.
    const update = () => {
      const s = scene.current;
      if (!s) return;
      const rect = element.getBoundingClientRect(), view = innerHeight;
      const progress = clamp01((view - rect.top) / (view + rect.height));
      s.setOpen(still.matches ? 1 : smooth(.22, .52, progress));
      s.setYaw(FRONT[current.current] + (still.matches ? 0 : (progress - .5) * SWEEP) + drag.current);
    };

    sync.current = update;
    const start = () => {
      ready.current ??= import('./box-story-scene').then(({createBoxStoryScene}) => {
        if (disposed) return null;
        scene.current = createBoxStoryScene(surface);
        scene.current.setActive(visible);
        update();
        return scene.current;
      }).catch(() => { setState('failed'); return null; });
      return ready.current;
    };

    // Yaklaşınca yükle, ekrandayken çiz.
    const near = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { near.disconnect(); setState(s => s === 'idle' ? 'loading' : s); void start(); }
    }, {rootMargin: '600px 0px'});
    const seen = new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting);
      scene.current?.setActive(visible);
    });
    near.observe(element); seen.observe(element);

    // Yatay sürükleme kutuyu çevirir; dikey hareket sayfayı kaydırmaya devam eder (touch-action: pan-y).
    let from: number | null = null;
    const down = (e: PointerEvent) => { from = e.clientX; element.setPointerCapture(e.pointerId); element.dataset.dragging = ''; };
    const move = (e: PointerEvent) => {
      if (from === null) return;
      drag.current += (e.clientX - from) / Math.max(240, element.clientWidth) * Math.PI * 1.4;
      from = e.clientX; update();
    };
    const up = () => { from = null; delete element.dataset.dragging; };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    addEventListener('scroll', update, {passive: true});
    addEventListener('resize', update);
    still.addEventListener('change', update);
    return () => {
      disposed = true;
      near.disconnect(); seen.disconnect();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      removeEventListener('scroll', update);
      removeEventListener('resize', update);
      still.removeEventListener('change', update);
      scene.current?.dispose(); scene.current = null; ready.current = null;
    };
  }, []);

  // Seçili kutuyu yükle ve göster; geçişte tuval kısa bir an solar (globals.css).
  const started = state === 'loading' || state === 'shown', shownOnce = useRef(false);
  useEffect(() => {
    if (!started) return;
    let cancelled = false;
    const element = stage.current;
    element?.setAttribute('data-switching', '');
    void ready.current?.then(async s => {
      if (!s) return;
      try {
        await Promise.all([s.show(modelUrl(box), flavourPhotos(box)), new Promise(r => setTimeout(r, shownOnce.current ? 280 : 0))]);
        if (cancelled) return;
        shownOnce.current = true;
        current.current = box; sync.current();
        setState('shown');
        element?.removeAttribute('data-switching');
        // Sıradaki kutuyu boşta önceden getir; noktaya basınca beklemesin.
        const next = BOXES[(BOXES.indexOf(box) + 1) % BOXES.length];
        (window.requestIdleCallback ?? setTimeout)(() => void fetch(modelUrl(next)).catch(() => {}));
      } catch { if (!cancelled) setState('failed'); }
    });
    return () => { cancelled = true; };
  }, [box, started]);

  const name = t(`storyBoxes.${box}`);
  return <div className="story-visual" data-state={state}>
    <div className="story-stage" ref={stage}>
      <Image className="story-poster" src={poster} alt={t('storyPosterAlt')} width={900} height={900} sizes="(max-width: 800px) 90vw, 48vw"/>
      <canvas ref={canvas} className="story-canvas" role="img" aria-label={t('storyModelLabel', {name})}/>
      {state === 'shown' && <p className="story-hint" aria-hidden="true">{t('storyDrag')}</p>}
    </div>
    {state !== 'failed' && <div className="story-picker">
      <p className="story-name" lang="fr" aria-live="polite">{name}</p>
      <div className="story-dots" role="group" aria-label={t('storyBoxesLabel')}>
        {BOXES.map(b => <button key={b} type="button" aria-pressed={b === box} aria-label={t(`storyBoxes.${b}`)} onClick={() => setBox(b)}/>)}
      </div>
    </div>}
  </div>;
}
