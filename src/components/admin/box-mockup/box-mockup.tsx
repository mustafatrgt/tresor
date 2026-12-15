'use client';
import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {foldStage} from '@/lib/packaging/kaleido-dieline';
import {palaisStage} from '@/lib/packaging/palais-dieline';
import {bagStage} from '@/lib/packaging/bag-dieline';
import type {KaleidoInsert} from '@/lib/packaging/kaleido-inserts';
import type {BoxModel, BoxScene, Finish, Inside, Preset} from './scene';
import type {KaleidoPrints} from './kaleido-model';

/**
 * The packaging mockup in the panel: a box folded from its dieline in 3D. three.js is loaded only when
 * this component mounts, so the rest of the panel does not carry it. The print textures come from a staff-only route.
 */
export function BoxMockup({model, insert, outsideUrl, insideUrl, separatorUrl, portionUrl, coverUrl, cakeBoxUrl, castleUrl, castleCoverUrl, castleCakeBoxUrl, boxes, name, fileName}: {
  model: BoxModel; insert?: KaleidoInsert; outsideUrl: string; insideUrl?: string; separatorUrl?: string; portionUrl?: string; coverUrl?: string; cakeBoxUrl?: string; castleUrl?: string; castleCoverUrl?: string; castleCakeBoxUrl?: string;
  /** A bag's Kaleido-die boxes, carried inside it: their own prints. */
  boxes?: KaleidoPrints[]; name: string; fileName: string;
}) {
  const t = useTranslations('Packaging');
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<BoxScene | null>(null);
  const [fold, setFold] = useState(1), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [preset, setPreset] = useState<Preset | null>('closed');
  const [inside, setInside] = useState<Inside>(insideUrl ? 'print' : 'white'), [finish, setFinish] = useState<Finish>('matte'), [spin, setSpin] = useState(false);
  const [separator, setSeparator] = useState(true), [reveal, setReveal] = useState(false);
  const stage = model === 'palais' ? palaisStage(fold) : model === 'palaisBag' || model === 'sharedBag' ? bagStage(fold, castleUrl ? 'castle' : boxes?.length ? 'boxes' : undefined) : foldStage(fold);

  // Compared by value: the list is rebuilt on every render of the page.
  const boxesKey = JSON.stringify(boxes ?? []);
  useEffect(() => {
    let disposed = false;
    const element = canvas.current;
    if (!element) return;
    const background = getComputedStyle(element).getPropertyValue('--color-canvas').trim() || 'white';
    import('./scene').then(({createBoxScene}) => {
      if (disposed) return;
      box.current = createBoxScene(element, {model, insert, outsideUrl, insideUrl, separatorUrl, portionUrl, coverUrl, cakeBoxUrl, castleUrl, castleCoverUrl, castleCakeBoxUrl, boxes: JSON.parse(boxesKey) as KaleidoPrints[], background, onFold: setFold, onReady: () => setReady(true)});
    }).catch(() => setFailed(true));
    return () => { disposed = true; box.current?.dispose(); box.current = null; };
  }, [model, insert, outsideUrl, insideUrl, separatorUrl, portionUrl, coverUrl, cakeBoxUrl, castleUrl, castleCoverUrl, castleCakeBoxUrl, boxesKey]);

  // The castle's views also open or close its message cover: open shows it uncovered, closed and flat sealed.
  const choose = (name: Preset) => {
    setPreset(name); box.current?.preset(name);
    if (coverUrl && name !== 'top') setReveal(name === 'open');
  };
  const download = async () => {
    const blob = await box.current?.snapshot();
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = `${fileName}-${stage}${reveal ? '-open' : ''}.png`; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };

  return <section className="box-mockup" aria-label={t('viewerLabel', {name})}>
    <div className="box-mockup-stage">
      <canvas ref={canvas} className="box-mockup-canvas"/>
      {!ready && <p className="box-mockup-loading" role="status">{t(failed ? 'failed' : 'loading')}</p>}
      <p className="box-mockup-hint">{t('hint')}</p>
    </div>
    <div className="box-mockup-bar">
      <div className="box-mockup-row">
        <div className="box-mockup-segment" role="group" aria-label={t('viewsLabel')}>
          {(['flat', 'open', 'closed', 'top'] as const).map(name =>
            <button key={name} type="button" aria-pressed={preset === name} onClick={() => choose(name)}>{t(`views.${name}`)}</button>)}
        </div>
        <div className="box-mockup-actions">
          <button type="button" className="button" onClick={() => { setPreset(null); setReveal(false); box.current?.play(); }} disabled={!ready}>{t('play')}</button>
          <button type="button" className="button button-outline" onClick={download} disabled={!ready}>{t('download')}</button>
        </div>
      </div>
      <label className="box-mockup-fold">
        <span>{t('fold')}</span>
        <input type="range" min={0} max={1000} value={Math.round(fold * 1000)} disabled={!ready}
          onChange={event => { setPreset(null); box.current?.setFold(Number(event.target.value) / 1000); }}/>
        <output>{t(`stages.${stage}`)}</output>
      </label>
      <div className="box-mockup-row">
        {model === 'kaleido' && <Segment label={t('inside')} value={inside} options={insideUrl ? ['print', 'white', 'kraft'] : ['white', 'kraft']} onPick={v => { setInside(v); box.current?.setInside(v); }}/>}
        <Segment label={t('finish')} value={finish} options={['matte', 'gloss']} onPick={v => { setFinish(v); box.current?.setFinish(v); }}/>
        {separatorUrl && <Segment label={t('separator')} value={separator ? 'shown' : 'hidden'} options={['shown', 'hidden']} onPick={v => { setSeparator(v === 'shown'); box.current?.setSeparator(v === 'shown'); }}/>}
        {coverUrl && <Segment label={t('reveal')} value={reveal ? 'on' : 'off'} options={['off', 'on']} onPick={v => { setPreset(null); setReveal(v === 'on'); box.current?.setReveal(v === 'on'); }}/>}
        <Segment label={t('spin')} value={spin ? 'on' : 'off'} options={['off', 'on']} onPick={v => { setSpin(v === 'on'); box.current?.setSpin(v === 'on'); }}/>
      </div>
    </div>
  </section>;
}

type Option = 'print' | 'white' | 'kraft' | 'matte' | 'gloss' | 'off' | 'on' | 'shown' | 'hidden';
function Segment<V extends Option>({label, value, options, onPick}: {label: string; value: V; options: V[]; onPick: (value: V) => void}) {
  const t = useTranslations('Packaging');
  return <div className="box-mockup-field">
    <span>{label}</span>
    <div className="box-mockup-segment" role="group" aria-label={label}>
      {options.map(option => <button key={option} type="button" aria-pressed={value === option} onClick={() => onPick(option)}>{t(`options.${option as Option}`)}</button>)}
    </div>
  </div>;
}
