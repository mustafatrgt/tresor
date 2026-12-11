'use client';
import {useEffect, useId, useMemo, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';

/*
 * Dashboard charts drawn as plain SVG/HTML. Colours come from the --chart-* tokens in globals.css
 * (checked for colour-blind separation and contrast on the panel surface). Every chart has a text
 * or table equivalent, and values are never shown by colour alone.
 */

export type Format = 'money' | 'number' | 'percent';

export function useFormat() {
  const locale = useLocale(), tag = locale === 'tr' ? 'tr-TR' : 'en-GB';
  return useMemo(() => {
    const money = new Intl.NumberFormat(tag, {style: 'currency', currency: 'TRY', maximumFractionDigits: 0});
    const moneyCompact = new Intl.NumberFormat(tag, {style: 'currency', currency: 'TRY', notation: 'compact', maximumFractionDigits: 1});
    const number = new Intl.NumberFormat(tag), compact = new Intl.NumberFormat(tag, {notation: 'compact', maximumFractionDigits: 1});
    const percent = new Intl.NumberFormat(tag, {style: 'percent', maximumFractionDigits: 1});
    return {
      value: (v: number, format: Format) => format === 'money' ? money.format(v / 100) : format === 'percent' ? percent.format(v) : number.format(v),
      /** Axis labels: compact for the whole axis once its top passes ₺10.000 / 10.000, so ticks share one style. */
      tick: (v: number, format: Format, top: number) => format === 'money' ? (top >= 1000000 ? moneyCompact.format(v / 100) : money.format(v / 100)) : format === 'percent' ? percent.format(v) : (top >= 10000 ? compact.format(v) : number.format(v))
    };
  }, [tag]);
}

/** Rounds the axis top up to 1, 2, 2.5 or 5 × a power of ten so the ticks read cleanly. */
function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value)), unit = value / power;
  return ([1, 2, 2.5, 5, 10].find(step => unit <= step) ?? 10) * power;
}

function useWidth<T extends HTMLElement>(initial: number) {
  const ref = useRef<T>(null), [width, setWidth] = useState(initial);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Smooth line through the points that never overshoots them (monotone cubic, Fritsch–Carlson). */
function smooth(pts: readonly (readonly [number, number])[]) {
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
  const n = pts.length, dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1); }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

const prefersStill = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A figure that counts up to its value when it first appears (still for reduced-motion users). */
export function AnimatedNumber({value, format, delay = 0}: {value: number; format: Format; delay?: number}) {
  const f = useFormat(), [shown, setShown] = useState(value), from = useRef(0);
  useEffect(() => {
    let frame = 0;
    if (prefersStill() || value === 0) { frame = requestAnimationFrame(() => setShown(value)); from.current = value; return () => cancelAnimationFrame(frame); }
    const start = performance.now() + delay, origin = from.current, duration = 1100;
    const step = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / duration)), eased = 1 - Math.pow(1 - k, 4);
      const next = origin + (value - origin) * eased;
      setShown(format === 'percent' ? next : Math.round(next));
      if (k < 1) frame = requestAnimationFrame(step); else from.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, format, delay]);
  return <span className="admin-figure" aria-label={f.value(value, format)}><span aria-hidden="true">{f.value(shown, format)}</span></span>;
}

export type TrendPoint = {label: string; full: string; value: number; previous?: number};

/** Area chart for one measure over time, with the previous period as a thin comparison line. */
export function TrendChart({points, format, title, currentLabel, previousLabel, height = 240, tone = 'light'}: {points: readonly TrendPoint[]; format: Format; title: string; currentLabel: string; previousLabel?: string; height?: number; tone?: 'light' | 'dark'}) {
  const f = useFormat(), t = useTranslations('AdminShell'), id = useId(), gradient = 'g' + id.replace(/[^a-zA-Z0-9_-]/g, '');
  const [box, width] = useWidth<HTMLDivElement>(760);
  const [active, setActive] = useState<number | null>(null);
  const hasPrevious = previousLabel !== undefined && points.some(p => p.previous !== undefined);
  const left = format === 'money' ? 64 : 40, right = 12, top = 14, bottom = 26;
  const plotW = width - left - right, plotH = height - top - bottom;
  // With no data yet the axis still needs readable steps: ₺1.000 for money, 10 for counts.
  const max = niceMax(Math.max(...points.map(p => Math.max(p.value, hasPrevious ? p.previous ?? 0 : 0)), format === 'money' ? 100000 : format === 'percent' ? 0.01 : 4));
  const x = (i: number) => left + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => top + plotH - (v / max) * plotH;
  const line = (key: 'value' | 'previous') => smooth(points.map((p, i) => [x(i), y(p[key] ?? 0)] as const));
  const area = points.length ? `${line('value')}L${x(points.length - 1).toFixed(1)},${y(0)}L${x(0).toFixed(1)},${y(0)}Z` : '';
  const last = points.length - 1;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(r => r * max);
  // Thin out date labels so they never collide: roughly one per 70px.
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 70))));
  const pick = (clientX: number) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect || !points.length) return;
    const ratio = (clientX - rect.left - left) / plotW;
    setActive(Math.min(points.length - 1, Math.max(0, Math.round(ratio * (points.length - 1)))));
  };
  const point = active === null ? null : points[active];
  return <figure className={`admin-chart admin-chart-${tone}`}>
    <figcaption className="sr-only">{title}</figcaption>
    {hasPrevious && <div className="admin-chart-legend" aria-hidden="true"><span><i className="key key-current"/>{currentLabel}</span><span><i className="key key-previous"/>{previousLabel}</span></div>}
    <div ref={box} className="admin-chart-plot" style={{height}}
      tabIndex={0} role="group" aria-label={title} aria-describedby={`${id}-hint`}
      onPointerMove={event => pick(event.clientX)} onPointerLeave={() => setActive(null)}
      onBlur={() => setActive(null)}
      onKeyDown={event => {
        if (!points.length) return;
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault();
          setActive(old => Math.min(points.length - 1, Math.max(0, (old ?? (event.key === 'ArrowRight' ? -1 : points.length)) + (event.key === 'ArrowRight' ? 1 : -1))));
        }
        if (event.key === 'Escape') setActive(null);
      }}>
      <span id={`${id}-hint`} className="sr-only">{t('chartKeys')}</span>
      <svg width={width} height={height} aria-hidden="true">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="admin-chart-stop-top"/><stop offset="1" className="admin-chart-stop-bottom"/></linearGradient></defs>
        {ticks.map(v => <g key={v} className="admin-chart-grid">
          <line x1={left} x2={width - right} y1={y(v)} y2={y(v)}/>
          <text x={left - 8} y={y(v)} dy="0.32em" textAnchor="end">{f.tick(v, format, max)}</text>
        </g>)}
        {points.map((p, i) => i % every === 0 || i === points.length - 1 ? <text key={p.full} className="admin-chart-x" x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'}>{(i === points.length - 1 || (points.length - 1 - i) >= every * 0.6) ? p.label : ''}</text> : null)}
        <path d={area} className="admin-chart-area" fill={`url(#${gradient})`}/>
        {hasPrevious && <path d={line('previous')} className="admin-chart-previous"/>}
        <path d={line('value')} className="admin-chart-line" pathLength={1}/>
        {last >= 0 && active === null && <g className="admin-chart-end" transform={`translate(${x(last).toFixed(1)},${y(points[last].value).toFixed(1)})`}><circle r={9} className="admin-chart-pulse"/><circle r={4}/></g>}
        {point && active !== null && <g>
          <line className="admin-chart-cross" x1={x(active)} x2={x(active)} y1={top} y2={top + plotH}/>
          {hasPrevious && point.previous !== undefined && <circle className="admin-chart-dot-previous" cx={x(active)} cy={y(point.previous)} r={4}/>}
          <circle className="admin-chart-dot" cx={x(active)} cy={y(point.value)} r={5}/>
        </g>}
      </svg>
      {point && active !== null && <div className="admin-chart-tip" role="status" style={{left: Math.min(Math.max(x(active), 90), width - 90), top: Math.max(0, y(point.value) - 12)}}>
        <strong>{point.full}</strong>
        <span><i className="key key-current"/>{currentLabel}<b>{f.value(point.value, format)}</b></span>
        {hasPrevious && point.previous !== undefined && <span><i className="key key-previous"/>{previousLabel}<b>{f.value(point.previous, format)}</b></span>}
      </div>}
    </div>
    <details className="admin-chart-table">
      <summary>{t('showTable')}</summary>
      <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th scope="col">{t('colDate')}</th><th scope="col" className="admin-num">{currentLabel}</th>{hasPrevious && <th scope="col" className="admin-num">{previousLabel}</th>}</tr></thead>
        <tbody>{points.map(p => <tr key={p.full}><td>{p.full}</td><td className="admin-num">{f.value(p.value, format)}</td>{hasPrevious && <td className="admin-num">{f.value(p.previous ?? 0, format)}</td>}</tr>)}</tbody>
      </table></div>
    </details>
  </figure>;
}

/** Tiny trend line for a stat tile; decorative, the tile's text carries the numbers. */
export function Sparkline({values}: {values: readonly number[]}) {
  const width = 96, height = 28, max = Math.max(...values, 1);
  if (values.length < 2) return null;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (width - 6) + 3, height - 4 - (v / max) * (height - 8)] as const);
  const last = pts[pts.length - 1];
  return <svg className="admin-spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
    <path d={smooth(pts)} pathLength={1}/>
    <circle cx={last[0]} cy={last[1]} r={3}/>
  </svg>;
}

export type BarRow = {key: string; label: React.ReactNode; value: number; note?: React.ReactNode};

/** Ranked horizontal bars with the value printed at the end of each bar. */
export function BarList({rows, format = 'number', empty}: {rows: readonly BarRow[]; format?: Format; empty: string}) {
  const f = useFormat(), max = Math.max(...rows.map(r => r.value), 0);
  if (!rows.length || max === 0) return <p className="admin-empty">{empty}</p>;
  return <ol className="admin-bars">{rows.map((row, i) => <li key={row.key} style={{'--i': i} as React.CSSProperties}>
    <div className="admin-bars-label">{row.label}</div>
    <strong className="admin-num">{f.value(row.value, format)}</strong>
    <div className="admin-bars-track"><span style={{width: `${Math.max(2, (row.value / max) * 100)}%`}}/></div>
    {row.note && <small className="admin-bars-note">{row.note}</small>}
  </li>)}</ol>;
}

export type FunnelStep = {key: string; label: string; value: number};

/** Each step as a share of the first, with the step-to-step conversion beside it. */
export function Funnel({steps, empty}: {steps: readonly FunnelStep[]; empty: string}) {
  const f = useFormat(), t = useTranslations('AdminShell'), first = steps[0]?.value ?? 0;
  if (!first) return <p className="admin-empty">{empty}</p>;
  return <ol className="admin-funnel">{steps.map((step, i) => {
    const prev = i ? steps[i - 1].value : 0;
    return <li key={step.key} style={{'--i': i} as React.CSSProperties}>
      <div className="admin-funnel-head"><span>{step.label}</span><strong className="admin-num">{f.value(step.value, 'number')}</strong></div>
      <div className="admin-funnel-track"><span style={{width: `${Math.max(1.5, (step.value / first) * 100)}%`}}/></div>
      {i > 0 && <small>{t('funnelStep', {rate: f.value(prev ? step.value / prev : 0, 'percent')})}</small>}
    </li>;
  })}</ol>;
}

/** Page views by weekday and hour. Darker cells are busier; the caption names the hovered cell. */
export function Heatmap({cells, empty}: {cells: readonly (readonly [number, number, number])[]; empty: string}) {
  const t = useTranslations('AdminShell'), locale = useLocale(), f = useFormat();
  const [active, setActive] = useState<readonly [number, number, number] | null>(null);
  const days = useMemo(() => Array.from({length: 7}, (_, i) => new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', {weekday: 'short'}).format(new Date(Date.UTC(2024, 0, 1 + i)))), [locale]);
  const grid = new Map(cells.map(c => [`${c[0]}-${c[1]}`, c[2]]));
  const max = Math.max(0, ...cells.map(c => c[2]));
  if (!max) return <p className="admin-empty">{empty}</p>;
  const peak = cells.reduce((a, b) => (b[2] > a[2] ? b : a));
  const describe = (c: readonly [number, number, number]) => t('heatCell', {day: days[c[0] - 1], from: String(c[1]).padStart(2, '0'), to: String((c[1] + 1) % 24).padStart(2, '0'), views: f.value(c[2], 'number')});
  return <figure className="admin-heat" aria-label={t('heatPeak', {cell: describe(peak)})}>
    <div className="admin-heat-grid" onPointerLeave={() => setActive(null)}>
      <span aria-hidden="true"/>
      {Array.from({length: 24}, (_, h) => <span key={h} className="admin-heat-hour" aria-hidden="true">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</span>)}
      {days.map((day, d) => <div key={day} className="admin-heat-row" style={{display: 'contents'}}>
        <span className="admin-heat-day" aria-hidden="true">{day}</span>
        {Array.from({length: 24}, (_, h) => {
          const v = grid.get(`${d + 1}-${h}`) ?? 0;
          return <span key={h} className="admin-heat-cell" aria-hidden="true" onPointerEnter={() => setActive([d + 1, h, v])}
            style={{'--heat': v ? `${Math.round(18 + (v / max) * 82)}%` : '0%', '--d': d + h} as React.CSSProperties}/>;
        })}
      </div>)}
    </div>
    <figcaption>{active ? describe(active) : t('heatPeak', {cell: describe(peak)})}</figcaption>
  </figure>;
}

export type Segment = {key: string; label: string; value: number};

/** One whole split into parts (thin bar) with a legend that names each part and its share. */
export function SegmentBar({segments, empty}: {segments: readonly Segment[]; empty: string}) {
  const f = useFormat(), total = segments.reduce((sum, s) => sum + s.value, 0);
  if (!total) return <p className="admin-empty">{empty}</p>;
  const shown = segments.filter(s => s.value > 0);
  // Colour follows the part, not its rank: the order passed in is fixed.
  const colorOf = (s: Segment) => (segments.indexOf(s) % 3) + 1;
  return <div className="admin-segment">
    <div className="admin-segment-bar" role="img" aria-label={shown.map(s => `${s.label} ${f.value(s.value / total, 'percent')}`).join(', ')}>
      {shown.map((s, i) => <span key={s.key} className={`series-${colorOf(s)}`} style={{flexGrow: s.value, '--i': i} as React.CSSProperties}/>)}
    </div>
    <ul>{shown.map(s => <li key={s.key}><i className={`key series-${colorOf(s)}`}/>{s.label}<strong className="admin-num">{f.value(s.value / total, 'percent')}</strong><small className="admin-num">{f.value(s.value, 'number')}</small></li>)}</ul>
  </div>;
}
