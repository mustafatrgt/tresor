// Trésor — Kalemlik Kule teknik çizim paftaları
//
// Çalıştırma:  node design/teknik/kalemlik-kule-teknik.mjs
// Çıktı:       pafta-1-genel.svg (A2, 1:2 + 1:1), pafta-2-acinimlar.svg (A1, 1:1)
// PDF:         inkscape pafta-1-genel.svg --export-type=pdf
//
// SVG birimi = kâğıt üzerinde mm. Ölçekli görünüşlerde gerçek ölçüler `view()`
// ile kâğıda dönüştürülür; ölçü yazıları her zaman gerçek mm'dir.

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));
const DATE = '07.11.2026';

/* ------------------------------------------------------------------ */
/*  Ana ölçüler (mm) — tek kaynak                                      */
/* ------------------------------------------------------------------ */
const T = 2;                 // gri mukavva kalınlığı
const B = { w: 90, d: 90, h: 300 };            // gövde dış
const FLOOR = 203;           // ara tabla üst yüzü (gövde üstünden)
const LID = { w: 94.6, h: 50 };                // geçme kapak dış
const WIN = { x: 9, top: 213, w: 72, h: 75 };  // kemerli pencere (R = w/2)
const DOOR_Y = 205.5;        // arka kapı üst kenarı
const PITCH = 40;            // tepsi aralığı
const CAKE = { w: 70, h: 28, deco: 5 };
const TRAY = { base: 80, leg: 39.5, legW: 60, tab: 8, tabW: 56, t: 0.5 };
const CARRIER = { w: 82, d: 82, wall: 10, pull: 20, base: 297.5 };
const LAYERS = [ // z: ön yüzden derinlik, h: yükseklik (taşıyıcı tabanından)
  { key: 'Ön plan', z: 15, h: 40 },
  { key: 'Ana figür', z: 35, h: 68 },
  { key: 'Arka plan', z: 55, h: 80 },
  { key: 'Fon', z: 76, h: 88 }
];
const RISER = { w: 84, h: 88, plate: 84, t: 1 };
const PEN_DEPTH = FLOOR - RISER.h - RISER.t;   // 114

/* ------------------------------------------------------------------ */
/*  Çizim yardımcıları                                                 */
/* ------------------------------------------------------------------ */
const n = v => +(+v).toFixed(3);
const fmt = v => String(Math.round(v * 10) / 10).replace('.', ',');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const STYLE = `
  text { font-family: ${FONT}; fill: #111; }
  .k   { stroke: #111; stroke-width: .35; fill: none; stroke-linejoin: round; }
  .kf  { stroke: #111; stroke-width: .35; fill: #fff; }
  .kt  { stroke: #555; stroke-width: .18; fill: none; }
  .h   { stroke: #111; stroke-width: .2;  fill: none; stroke-dasharray: 1.6 .8; }
  .c   { stroke: #888; stroke-width: .15; fill: none; stroke-dasharray: 8 1.5 1.5 1.5; }
  .b   { stroke: #1a5fb4; stroke-width: .3; fill: none; stroke-dasharray: 3 1.5; }
  .g   { fill: #dcdcdc; stroke: none; }
  .d   { stroke: #111; stroke-width: .15; fill: none; }
  .ar  { fill: #111; }
  .sec { fill: #4d4d4d; stroke: none; }
  .crd { fill: #a07a3c; stroke: none; }
  .ris { fill: #7a3a52; stroke: none; }
  .mag { fill: #c01c28; stroke: none; }
  .cake{ fill: #f1e4cf; stroke: #777; stroke-width: .2; }
  .ac  { stroke: #3584e4; stroke-width: .4; fill: none; }
  .zarf{ stroke: #c01c28; stroke-width: .3; fill: none; stroke-dasharray: 6 1.5 1.5 1.5; }
  .vw  { stroke: #7a3fb0; stroke-width: .25; fill: none; stroke-dasharray: 4 1 1 1 1 1; }
  .frame { stroke: #111; stroke-width: .7; fill: none; }
  .bal { stroke: #111; stroke-width: .25; fill: #fff; }
  .hd  { fill: #eeeeee; stroke: none; }
  .mute { fill: #888; }
`;

function view(ox, oy, s = 1) {
  return { X: x => n(ox + x * s), Y: y => n(oy + y * s), s };
}
const P = view(0, 0, 1); // kâğıt koordinatı

const rect = (v, x, y, w, h, cls) =>
  `<rect x="${v.X(x)}" y="${v.Y(y)}" width="${n(w * v.s)}" height="${n(h * v.s)}" class="${cls}"/>`;
const line = (v, x1, y1, x2, y2, cls) =>
  `<line x1="${v.X(x1)}" y1="${v.Y(y1)}" x2="${v.X(x2)}" y2="${v.Y(y2)}" class="${cls}"/>`;
const poly = (v, pts, cls, close = true) =>
  `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + v.X(p[0]) + ',' + v.Y(p[1])).join(' ')}${close ? ' Z' : ''}" class="${cls}"/>`;
const circle = (v, x, y, r, cls) =>
  `<circle cx="${v.X(x)}" cy="${v.Y(y)}" r="${n(r * v.s)}" class="${cls}"/>`;
const archD = (v, x, yTop, w, h) => {
  const r = w / 2, sp = yTop + r, b = yTop + h;
  return `M${v.X(x)},${v.Y(b)} L${v.X(x)},${v.Y(sp)} A${n(r * v.s)},${n(r * v.s)} 0 0 1 ${v.X(x + w)},${v.Y(sp)} L${v.X(x + w)},${v.Y(b)} Z`;
};
const arch = (v, x, yTop, w, h, cls) => `<path d="${archD(v, x, yTop, w, h)}" class="${cls}"/>`;

function text(x, y, s, { size = 2.8, anchor = 'start', weight = 400, rot = 0, cls = '', ls = 0 } = {}) {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}"`
    + (ls ? ` letter-spacing="${ls}"` : '')
    + (rot ? ` transform="rotate(${rot} ${n(x)} ${n(y)})"` : '')
    + (cls ? ` class="${cls}"` : '') + `>${esc(s)}</text>`;
}

function arrow(x, y, dx, dy) { // ucu (x,y), yönü (dx,dy)
  const L = 2.2, W = 0.65, bx = x - dx * L, by = y - dy * L, px = -dy * W, py = dx * W;
  return `<path d="M${n(x)},${n(y)} L${n(bx + px)},${n(by + py)} L${n(bx - px)},${n(by - py)} Z" class="ar"/>`;
}

function dimH(v, x1, x2, yObj, yDim, label = fmt(Math.abs(x2 - x1))) {
  const X1 = v.X(x1), X2 = v.X(x2), Yo = v.Y(yObj), Yd = v.Y(yDim), sg = Yd > Yo ? 1 : -1;
  let s = `<line x1="${X1}" y1="${n(Yo + sg)}" x2="${X1}" y2="${n(Yd + sg * 1.5)}" class="d"/>`
    + `<line x1="${X2}" y1="${n(Yo + sg)}" x2="${X2}" y2="${n(Yd + sg * 1.5)}" class="d"/>`;
  const span = Math.abs(X2 - X1);
  if (span > 7) {
    s += `<line x1="${X1}" y1="${Yd}" x2="${X2}" y2="${Yd}" class="d"/>` + arrow(X1, Yd, -1, 0) + arrow(X2, Yd, 1, 0);
    s += text((X1 + X2) / 2, Yd - 0.9, label, { size: 2.5, anchor: 'middle' });
  } else {
    s += `<line x1="${n(X1 - 4)}" y1="${Yd}" x2="${n(X2 + 4)}" y2="${Yd}" class="d"/>` + arrow(X1, Yd, 1, 0) + arrow(X2, Yd, -1, 0);
    s += text(X2 + 4.5, Yd + 0.9, label, { size: 2.5 });
  }
  return s;
}

function dimV(v, y1, y2, xObj, xDim, label = fmt(Math.abs(y2 - y1))) {
  const Y1 = v.Y(y1), Y2 = v.Y(y2), Xo = v.X(xObj), Xd = v.X(xDim), sg = Xd > Xo ? 1 : -1;
  let s = `<line x1="${n(Xo + sg)}" y1="${Y1}" x2="${n(Xd + sg * 1.5)}" y2="${Y1}" class="d"/>`
    + `<line x1="${n(Xo + sg)}" y1="${Y2}" x2="${n(Xd + sg * 1.5)}" y2="${Y2}" class="d"/>`;
  const span = Math.abs(Y2 - Y1);
  if (span > 7) {
    s += `<line x1="${Xd}" y1="${Y1}" x2="${Xd}" y2="${Y2}" class="d"/>` + arrow(Xd, Y1, 0, -1) + arrow(Xd, Y2, 0, 1);
    s += text(Xd - 0.9, (Y1 + Y2) / 2, label, { size: 2.5, anchor: 'middle', rot: -90 });
  } else {
    s += `<line x1="${Xd}" y1="${n(Y1 - 4)}" x2="${Xd}" y2="${n(Y2 + 4)}" class="d"/>` + arrow(Xd, Y1, 0, 1) + arrow(Xd, Y2, 0, -1);
    s += text(Xd - 0.9, Y2 + 4.5, label, { size: 2.5, anchor: 'end', rot: -90 });
  }
  return s;
}

function balloon(v, px, py, bx, by, num) {
  const X = v.X(px), Y = v.Y(py), dx = X - bx, dy = Y - by, L = Math.hypot(dx, dy) || 1, r = 3;
  return `<circle cx="${X}" cy="${Y}" r=".45" class="ar"/>`
    + `<line x1="${n(bx + dx / L * r)}" y1="${n(by + dy / L * r)}" x2="${X}" y2="${Y}" class="d"/>`
    + `<circle cx="${n(bx)}" cy="${n(by)}" r="${r}" class="bal"/>`
    + text(bx, by + 1, num, { size: 2.8, anchor: 'middle', weight: 600 });
}

function heading(x, y, title, scale, anchor = 'middle') {
  return text(x, y, title, { size: 3.6, weight: 600, anchor, ls: 0.3 })
    + (scale ? text(anchor === 'middle' ? x : x, y + 4.2, scale, { size: 2.6, anchor, cls: 'mute' }) : '');
}

function table(x, y, cols, rows, { size = 2.5, lh = 3.3, pad = 1.6 } = {}) {
  let s = '', cy = y;
  const headH = 6;
  const W = cols.reduce((a, c) => a + c.w, 0);
  s += `<rect x="${x}" y="${cy}" width="${W}" height="${headH}" class="hd"/>`;
  let cx = x;
  cols.forEach(c => { s += text(cx + pad, cy + 4, c.t, { size: 2.2, weight: 600, ls: 0.15 }); cx += c.w; });
  cy += headH;
  rows.forEach(r => {
    const lines = r.map(c => Array.isArray(c) ? c : [c]);
    const h = Math.max(...lines.map(l => l.length)) * lh + pad * 1.6;
    cx = x;
    lines.forEach((l, i) => {
      l.forEach((t, j) => { s += text(cx + pad, cy + pad + 2.1 + j * lh, t, { size, weight: i === 0 ? 600 : 400 }); });
      cx += cols[i].w;
    });
    cy += h;
    s += `<line x1="${x}" y1="${n(cy)}" x2="${x + W}" y2="${n(cy)}" class="kt"/>`;
  });
  s += `<rect x="${x}" y="${y}" width="${W}" height="${n(cy - y)}" class="k"/>`;
  cx = x;
  cols.slice(0, -1).forEach(c => { cx += c.w; s += `<line x1="${cx}" y1="${y}" x2="${cx}" y2="${n(cy)}" class="kt"/>`; });
  return { svg: s, bottom: cy };
}

function frame(W, H, info) {
  const tx = W - 10 - 180, ty = H - 10 - 40;
  let s = `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" class="frame"/>`;
  s += `<rect x="${tx}" y="${ty}" width="180" height="40" class="kf"/>`;
  s += `<line x1="${tx}" y1="${ty + 15}" x2="${tx + 180}" y2="${ty + 15}" class="k"/>`;
  s += `<line x1="${tx + 118}" y1="${ty}" x2="${tx + 118}" y2="${ty + 40}" class="k"/>`;
  [ty + 23, ty + 31].forEach(yy => { s += `<line x1="${tx + 118}" y1="${yy}" x2="${tx + 180}" y2="${yy}" class="kt"/>`; });
  s += text(tx + 4, ty + 9.5, 'TRÉSOR', { size: 7, weight: 600, ls: 1.6 });
  s += text(tx + 46, ty + 9.5, "L'ART D'OFFRIR", { size: 2.4, ls: 0.6, cls: 'mute' });
  s += text(tx + 4, ty + 22, 'Kalemlik Kule', { size: 4.2, weight: 600 });
  s += text(tx + 4, ty + 28.5, info.title, { size: 2.8 });
  s += text(tx + 4, ty + 35, info.sub, { size: 2.3, cls: 'mute' });
  s += text(tx + 121, ty + 6, 'PAFTA', { size: 1.9, cls: 'mute' }) + text(tx + 121, ty + 12, info.sheet, { size: 3.6, weight: 600 });
  s += text(tx + 150, ty + 6, 'REV.', { size: 1.9, cls: 'mute' }) + text(tx + 150, ty + 12, 'A', { size: 3.6, weight: 600 });
  s += text(tx + 121, ty + 18.5, 'ÖLÇEK', { size: 1.9, cls: 'mute' }) + text(tx + 121, ty + 21.8, info.scale, { size: 2.5 });
  s += text(tx + 121, ty + 26.5, 'BİRİM', { size: 1.9, cls: 'mute' }) + text(tx + 121, ty + 29.8, 'mm', { size: 2.5 });
  s += text(tx + 150, ty + 26.5, 'KÂĞIT', { size: 1.9, cls: 'mute' }) + text(tx + 150, ty + 29.8, info.paper, { size: 2.5 });
  s += text(tx + 121, ty + 34.5, 'TARİH', { size: 1.9, cls: 'mute' }) + text(tx + 121, ty + 37.8, DATE, { size: 2.5 });
  return s;
}

function legend(x, y, items) {
  let s = text(x, y, 'ÇİZGİ TİPLERİ', { size: 2.3, weight: 600, ls: 0.3 });
  items.forEach(([cls, label, kind], i) => {
    const yy = y + 5 + i * 4.6;
    if (kind === 'fill') s += `<rect x="${x}" y="${yy - 1.6}" width="12" height="3.2" class="${cls}"/>`;
    else s += `<line x1="${x}" y1="${yy}" x2="${x + 12}" y2="${yy}" class="${cls}"/>`;
    s += text(x + 15, yy + 0.9, label, { size: 2.5 });
  });
  return s;
}

function notes(x, y, title, list, width = 200) {
  let s = text(x, y, title, { size: 2.6, weight: 600, ls: 0.3 });
  let yy = y + 5;
  list.forEach((item, i) => {
    const lines = Array.isArray(item) ? item : [item];
    lines.forEach((l, j) => { s += text(x + (j ? 4 : 0), yy, (j ? '' : `${i + 1}. `) + l, { size: 2.5 }); yy += 3.6; });
    yy += 0.6;
  });
  return s;
}

function svgDoc(W, H, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
<style>${STYLE}</style>
<rect width="${W}" height="${H}" fill="#fff"/>
${body}
</svg>
`;
}

/* ------------------------------------------------------------------ */
/*  PAFTA 1 — Genel görünüşler, kesit, listeler (A2 594 × 420)        */
/* ------------------------------------------------------------------ */
function sheet1() {
  const W = 594, H = 420;
  let s = frame(W, H, { title: 'Genel görünüşler, kesit A–A ve parça listesi', sub: 'Gövde 90 × 90 × 300 · 5 pasta 70 × 70 × 28', sheet: '1 / 2', scale: '1:2 · 1:1', paper: 'A2' });

  /* --- Ön görünüş 1:2 --- */
  const f = view(50, 46, 0.5);
  s += heading(f.X(45), 20, 'ÖN GÖRÜNÜŞ', '1:2');
  s += rect(f, -2.3, -2, LID.w, LID.h, 'k');
  s += poly(f, [[0, 48], [0, 300], [90, 300], [90, 48]], 'k', false);
  s += arch(f, WIN.x, WIN.top, WIN.w, WIN.h, 'k');
  s += line(f, 0, 0, 90, 0, 'h') + line(f, 2, FLOOR, 88, FLOOR, 'h') + line(f, 2, FLOOR + T, 88, FLOOR + T, 'h') + line(f, 2, 298, 88, 298, 'h');
  s += line(f, 2, 0, 2, 298, 'h') + line(f, 88, 0, 88, 298, 'h');
  s += line(f, 45, -10, 45, 308, 'c');
  // kesit işareti A–A
  [[-12, 'A'], [312, 'A']].forEach(([y, l]) => {
    s += `<line x1="${f.X(45)}" y1="${f.Y(y) - 2}" x2="${f.X(45)}" y2="${f.Y(y) + 2}" stroke="#111" stroke-width=".7"/>`;
    s += `<line x1="${f.X(45)}" y1="${f.Y(y)}" x2="${f.X(45) + 6}" y2="${f.Y(y)}" class="d"/>` + arrow(f.X(45) + 6, f.Y(y), 1, 0);
    s += text(f.X(45) + 8, f.Y(y) + 1, l, { size: 3.4, weight: 600 });
  });
  s += dimV(f, -2, 300, -2.3, -34, '302');
  s += dimV(f, -2, 48, -2.3, -18, '50');
  s += dimH(f, 0, 90, 300, 330, '90');
  s += dimH(f, -2.3, 92.3, -2, -26, fmt(LID.w));
  s += text(f.X(45), f.Y(255), 'B', { size: 3, weight: 600, anchor: 'middle' });
  s += `<circle cx="${f.X(45)}" cy="${f.Y(250)}" r="${n(46 * f.s)}" class="c"/>`;

  /* --- Yan görünüş 1:2 --- */
  const sv = view(142, 46, 0.5);
  s += heading(sv.X(45), 20, 'YAN GÖRÜNÜŞ (sağdan)', '1:2');
  s += rect(sv, -2.3, -2, LID.w, LID.h, 'k');
  s += poly(sv, [[0, 48], [0, 300], [90, 300], [90, 48]], 'k', false);
  s += line(sv, 0, 0, 90, 0, 'h') + line(sv, 2, FLOOR, 88, FLOOR, 'h') + line(sv, 2, FLOOR + T, 88, FLOOR + T, 'h');
  s += line(sv, 88, DOOR_Y, 90, DOOR_Y, 'k');
  s += text(sv.X(118), sv.Y(DOOR_Y) + 1, 'arka kapı ek yeri', { size: 2.2, cls: 'mute' });
  s += dimH(sv, 0, 90, 300, 330, '90');
  s += dimV(sv, 0, DOOR_Y, 90, 112, fmt(DOOR_Y));

  /* --- Üst görünüş 1:2 --- */
  const tv = view(50, 250, 0.5);
  s += heading(tv.X(45), 244, 'ÜST GÖRÜNÜŞ', null);
  s += rect(tv, -2.3, -2.3, LID.w, LID.w, 'k');
  s += rect(tv, 0, 0, 90, 90, 'h');
  s += line(tv, 45, -8, 45, 98, 'c') + line(tv, -8, 45, 98, 45, 'c');
  s += dimH(tv, -2.3, 92.3, 92.3, 108, fmt(LID.w));
  s += dimV(tv, -2.3, 92.3, 92.3, 108, fmt(LID.w));
  s += text(tv.X(45), tv.Y(84), 'ÖN', { size: 2.4, anchor: 'middle', cls: 'mute' });

  /* --- Detay B: pencere 1:1 --- */
  const d = view(128, 22, 1); // gerçek y 200 → kâğıt 222
  s += heading(d.X(45), 216, 'DETAY B — PENCERE', null);
  s += poly(d, [[0, 200], [0, 300], [90, 300], [90, 200]], 'k', false);
  s += `<path d="M${d.X(-2)},${d.Y(200)} L${d.X(30)},${d.Y(200)} L${d.X(33)},${d.Y(197)} L${d.X(37)},${d.Y(203)} L${d.X(40)},${d.Y(200)} L${d.X(92)},${d.Y(200)}" class="kt"/>`;
  s += line(d, 2, FLOOR + T, 88, FLOOR + T, 'h');
  s += arch(d, WIN.x, WIN.top, WIN.w, WIN.h, 'k');
  s += rect(d, 5, 209, 80, 83, 'ac');
  s += line(d, 45, 206, 45, 296, 'c') + line(d, 4, 249, 86, 249, 'c');
  const ang = -Math.PI / 4, ax = 45 + 36 * Math.cos(ang), ay = 249 + 36 * Math.sin(ang);
  s += `<line x1="${d.X(45)}" y1="${d.Y(249)}" x2="${d.X(ax)}" y2="${d.Y(ay)}" class="d"/>` + arrow(d.X(ax), d.Y(ay), Math.cos(ang), Math.sin(ang));
  s += text(d.X(58), d.Y(236), 'R36', { size: 2.6 });
  s += dimH(d, 0, WIN.x, 300, 309, '9') + dimH(d, WIN.x, WIN.x + WIN.w, 300, 309, '72') + dimH(d, WIN.x + WIN.w, 90, 300, 309, '9');
  s += dimV(d, FLOOR + T, WIN.top, 90, 96, '8') + dimV(d, WIN.top, WIN.top + WIN.h, 90, 96, '75') + dimV(d, WIN.top + WIN.h, 300, 90, 96, '12');
  s += dimV(d, WIN.top, WIN.top + WIN.w / 2, 0, -6, '36');
  s += text(d.X(45), 340, 'Pencere üstü gövde üstünden 213 · asetat 80 × 83 (mavi)', { size: 2.3, anchor: 'middle', cls: 'mute' });
  s += text(d.X(45), 344, '1:1', { size: 2.6, anchor: 'middle', cls: 'mute' });

  /* --- Kesit A–A 1:1 --- */
  const a = view(276, 68, 1);
  s += heading(a.X(45), 50, 'KESİT A–A', '1:1 · hediye hâli');
  // kapak
  s += rect(a, -2.3, -2, T, LID.h, 'sec') + rect(a, 90.3, -2, T, LID.h, 'sec') + rect(a, -2.3, -2, LID.w, T, 'sec');
  // gövde
  s += rect(a, 0, 0, T, WIN.top, 'sec') + rect(a, 0, WIN.top + WIN.h, T, 300 - WIN.top - WIN.h, 'sec');
  s += rect(a, 88, 0, T, 205, 'sec') + rect(a, 88, DOOR_Y, T, 300 - DOOR_Y, 'sec');
  s += rect(a, 2, 298, 86, T, 'sec') + rect(a, 2, FLOOR, 86, T, 'sec');
  s += rect(a, 85, FLOOR + T, 3, 3, 'sec');
  s += rect(a, 87.2, FLOOR + T + 0.6, 0.8, 1.8, 'mag') + rect(a, 88, DOOR_Y + 0.6, 0.8, 1.8, 'mag');
  s += `<path d="M${a.X(88)},${a.Y(300)} A${1.6},${1.6} 0 0 0 ${a.X(89.6)},${a.Y(298.4)}" class="k"/>`;
  s += line(a, 2.4, 209, 2.4, 292, 'ac');
  s += line(a, 2.4, 3, 2.4, FLOOR, 'h') + line(a, 87.6, 3, 87.6, FLOOR, 'h');
  // tepsiler + pastalar
  for (let i = 0; i < 5; i++) {
    const yb = FLOOR - PITCH * i;
    s += rect(a, 15, yb - TRAY.leg, 60, TRAY.leg, 'kt');
    s += rect(a, 10, yb - CAKE.h, CAKE.w, CAKE.h, 'cake');
    s += rect(a, 20, yb - CAKE.h - CAKE.deco, 50, CAKE.deco, 'h');
    s += rect(a, 5, yb - TRAY.t, TRAY.base, TRAY.t, 'sec');
  }
  s += text(a.X(45), a.Y(FLOOR - 12), 'pasta 70 × 70 × 28', { size: 2.2, anchor: 'middle', cls: 'mute' });
  // sahne kartuşu
  const cb = CARRIER.base;
  s += rect(a, 3, cb - CARRIER.wall, CARRIER.d, CARRIER.wall, 'kt');
  s += rect(a, 3, cb, CARRIER.d, 0.5, 'crd') + rect(a, 3 + CARRIER.d - 0.5, cb - CARRIER.pull, 0.5, CARRIER.pull, 'crd');
  LAYERS.forEach(l => { s += rect(a, l.z, cb - l.h, 0.6, l.h, 'crd'); });
  [78.5, 80.5].forEach(z => { s += rect(a, z, cb - RISER.h, RISER.t, RISER.h, 'ris'); });
  s += rect(a, 82.5, cb - RISER.plate, RISER.t, RISER.plate, 'ris');
  // ölçüler
  s += dimV(a, -2, 300, -2.3, -28, '302');
  s += dimV(a, 0, FLOOR, 0, -15, fmt(FLOOR));
  s += dimV(a, FLOOR + T, 298, 0, -15, fmt(298 - FLOOR - T));
  s += dimV(a, FLOOR - PITCH, FLOOR, 90, 99, '40');
  s += dimV(a, FLOOR - TRAY.leg, FLOOR, 90, 106, fmt(TRAY.leg));
  s += dimH(a, 0, 90, 300, 312, '90');
  s += dimH(a, LAYERS[0].z, LAYERS[1].z, cb, 322, '20');
  s += dimH(a, 0, LAYERS[0].z, cb, 322, '15') + dimH(a, LAYERS[1].z, LAYERS[2].z, cb, 322, '20') + dimH(a, LAYERS[2].z, LAYERS[3].z, cb, 322, '21');
  // balonlar
  const R = a.X(114), Lf = a.X(-38);
  s += balloon(a, 91.3, 12, R, a.Y(12), 2);
  s += balloon(a, 87.6, 30, R, a.Y(30), 5);
  s += balloon(a, 80, FLOOR - PITCH - 0.25, R, a.Y(150), 6);
  s += balloon(a, 75, FLOOR - PITCH * 2 - 30, R, a.Y(120), 7);
  s += balloon(a, 86.5, FLOOR + 3.5, R, a.Y(196), 15);
  s += balloon(a, 88.4, DOOR_Y + 1.5, R, a.Y(214), 12);
  s += balloon(a, 81, 240, R, a.Y(238), 13);
  s += balloon(a, 89, 270, R, a.Y(262), 11);
  s += balloon(a, 60, cb + 0.25, R, a.Y(286), 9);
  s += balloon(a, 1, 120, Lf, a.Y(120), 1);
  s += balloon(a, 20, FLOOR + 1, Lf, a.Y(196), 8);
  s += balloon(a, 2.4, 236, Lf, a.Y(232), 4);
  s += balloon(a, LAYERS[0].z + 0.3, 272, Lf, a.Y(268), 10);
  s += text(a.X(45), 404, 'Not: 7 numaralı kurdele tepsi ayaklarındaki deliklerden geçer (bkz. Pafta 2).', { size: 2.2, anchor: 'middle', cls: 'mute' });

  /* --- Parça listesi --- */
  const TX = 404;
  s += text(TX, 26, 'PARÇA LİSTESİ', { size: 3.2, weight: 600, ls: 0.4 });
  const parts = table(TX, 30, [{ t: 'NO', w: 8 }, { t: 'PARÇA', w: 36 }, { t: 'AD.', w: 8 }, { t: 'MALZEME / NOT', w: 84 }, { t: 'ÖLÇÜ', w: 36 }], [
    ['1', 'Gövde', '1', ['2 mm gri mukavva (G1–G6), colorway kaplama', 'kâğıdı, sıcak varak altın'], '90 × 90 × 300'],
    ['2', 'Geçme kapak', '1', ['2 mm gri mukavva (K1–K3), kaplama, varak;', 'gövdeye 0,3 mm/yan boşlukla geçer'], '94,6 × 94,6 × 50'],
    ['3', 'Kapak kurdelesi', '1', '25 mm saten, kapak çevresi + fiyonk', '≈ 600'],
    ['4', 'Pencere asetatı', '1', '0,3 mm PET, G1 iç yüzüne yapıştırılır', '80 × 83'],
    ['5', 'Gıda gömleği', '1', ['Glassine kaplı karton, gıdaya uygun;', 'kuleye geçer, kalemlikte atılır'], '85 × 85 × 200'],
    ['6', 'Pasta tepsisi', '5', ['400 g/m² GC1, gıdaya uygun; çift katlı', 'ayaklar üstteki tepsiyi taşır'], ['taban 80 × 80', 'ayak 39,5']],
    ['7', 'Tepsi kurdelesi', '5', '6 mm saten, ayak deliklerinden geçer', '140'],
    ['8', 'Ara tabla', '1', '2 mm gri mukavva (G6), kuleyi sahneden ayırır', '86 × 86'],
    ['9', 'Sahne taşıyıcı', '1', ['0,5 mm karton; 4 çift yarık, yan duvar,', 'arka çekme dili'], '82 × 82'],
    ['10', 'Sahne katmanı', '4', ['350 g/m² karton, dijital baskı, lazer kesim;', 'özel güne göre değişen tek set'], ['82 × 88 / 80', '/ 68 / 40']],
    ['11', 'Arka kapı', '1', '2 mm gri mukavva (G3), alttan kumaş menteşe', '90 × 94,5'],
    ['12', 'Mıknatıs', '4', 'Neodim; 2 kapıda, 2 dayama çıtasında', 'Ø6 × 1,5'],
    ['13', 'Yükseltici duvar', '2', ['1 mm gri mukavva, kaplı; A/B yarıklı,', 'düz hâlde kartuş arkasında gelir'], '84 × 88'],
    ['14', 'Yükseltici platform', '1', '1 mm gri mukavva, kaplı', '84 × 84'],
    ['15', 'Dayama çıtası', '1', '3 mm mukavva, ara tabla altı arka kenar', '86 × 3 × 3']
  ]);
  s += parts.svg;

  /* --- Mukavva kesim listesi --- */
  const by = parts.bottom + 12;
  s += text(TX, by - 4, 'MUKAVVA KESİM LİSTESİ — 2 mm gri mukavva', { size: 3.2, weight: 600, ls: 0.4 });
  const board = table(TX, by, [{ t: 'KOD', w: 12 }, { t: 'PARÇA', w: 40 }, { t: 'AD.', w: 9 }, { t: 'ÖLÇÜ', w: 30 }, { t: 'NOT', w: 81 }], [
    ['G1', 'Ön panel', '1', '90 × 300', 'Kemerli pencere kesimi (Detay B)'],
    ['G2', 'Arka panel (sabit)', '1', '90 × 205', ''],
    ['G3', 'Arka kapı', '1', '90 × 94,5', 'Üstte 0,5 mm boşluk; alttan menteşe'],
    ['G4', 'Yan panel', '2', '86 × 300', 'Ön ve arka panel arasına'],
    ['G5', 'Taban', '1', '86 × 86', 'Kapı bu kenara menteşelenir'],
    ['G6', 'Ara tabla', '1', '86 × 86', 'Üst yüzü gövde üstünden 203'],
    ['K1', 'Kapak tavanı', '1', '94,6 × 94,6', ''],
    ['K2', 'Kapak ön / arka', '2', '94,6 × 48', ''],
    ['K3', 'Kapak yan', '2', '90,6 × 48', 'K2 arasına; iç ölçü 90,6']
  ]);
  s += board.svg;

  /* --- Notlar + çizgi tipleri --- */
  s += notes(20, 356, 'GENEL NOTLAR', [
    'Ölçüler mm; aksi belirtilmedikçe dış ölçü. Tolerans: mukavva ±0,5, karton kesim ±0,3.',
    'Kaplama kâğıdı açınımı ve varak kalıpları üreticinin standardına göre, 15 mm içe dönüş payıyla hazırlanır.',
    'Varak: kalıp 1 = line-art, çerçeve, logo (her günde aynı) · kalıp 2 = gün başlığı. Kişisel mesaj dijital baskı.',
    'Gıdaya temas eden parçalar (5, 6) gıdaya uygunluk belgeli olmalı.',
    'Tepsi ayakları yük taşır: 4 dolu tepsi (≈ 0,6 kg) ile ezilme testi yapılmalı.',
    `Kalemlik hâli: gömlek atılır, yükseltici kurulur → derinlik ${FLOOR} − ${RISER.h} − ${RISER.t} = ${PEN_DEPTH} mm.`
  ]);
  s += legend(TX, board.bottom + 9, [
    ['k', 'Görünen kenar'], ['h', 'Görünmeyen kenar'], ['c', 'Eksen'], ['sec', 'Kesitte mukavva', 'fill'],
    ['crd', 'Sahne kartonu (9, 10)', 'fill'], ['ris', 'Yükseltici (13, 14)', 'fill'], ['ac', 'Asetat'], ['mag', 'Mıknatıs', 'fill']
  ]);

  return svgDoc(W, H, s);
}

/* ------------------------------------------------------------------ */
/*  PAFTA 2 — İç parça açınımları 1:1 (A1 841 × 594)                  */
/* ------------------------------------------------------------------ */
function sheet2() {
  const W = 841, H = 594;
  let s = frame(W, H, { title: 'İç parça açınımları (bıçak / lazer)', sub: 'Tüm açınımlar 1:1 — baskıda ölçeklendirmeyin', sheet: '2 / 2', scale: '1:1', paper: 'A1' });

  /* --- 5 Gıda gömleği --- */
  const ln = view(30, 56, 1);
  s += heading(30, 24, '5 — GIDA GÖMLEĞİ', '1:1 · 1 adet · glassine kaplı karton', 'start');
  const xs = [12, 97, 182, 267, 352];
  s += poly(ln, [[0, 3], [12, 0], [12, 200], [0, 197]], 'g');
  s += poly(ln, [[12, 0], [352, 0], [352, 200], [12, 200], [0, 197], [0, 3]], 'k');
  xs.slice(0, 4).forEach(x => { s += line(ln, x, 0, x, 200, 'b'); });
  ['ÖN', 'SAĞ', 'ARKA', 'SOL'].forEach((t, i) => { s += text(ln.X(xs[i] + 42.5), ln.Y(104), t, { size: 5, anchor: 'middle', cls: 'mute', ls: 1 }); });
  s += text(ln.X(6), ln.Y(100), 'tutkal', { size: 2.2, anchor: 'middle', rot: -90, cls: 'mute' });
  s += dimH(ln, 0, 12, 0, -8, '12');
  xs.slice(0, 4).forEach((x, i) => { s += dimH(ln, x, xs[i + 1], 0, -8, '85'); });
  s += dimH(ln, 0, 352, 0, -16, '352');
  s += dimV(ln, 0, 200, 352, 362, '200');
  s += text(30, 270, 'Gıdaya temas eden yüz: glassine. Yapıştırma payında gıdaya uygun tutkal. Kuleye alttan açık tüp olarak geçer.', { size: 2.5, cls: 'mute' });

  /* --- 6 Pasta tepsisi --- */
  const tr = view(574, 100, 1);
  s += heading(447, 24, '6 — PASTA TEPSİSİ', '1:1 · 5 adet · 400 g/m² GC1, gıdaya uygun', 'start');
  const lw = TRAY.legW / 2, tw = TRAY.tabW / 2, a1 = 40, a2 = 40 + TRAY.leg, a3 = a2 + TRAY.leg, a4 = a3 + TRAY.tab;
  const half = sg => [[sg * a1, -lw], [sg * a3, -lw], [sg * a3, -tw], [sg * a4, -tw], [sg * a4, tw], [sg * a3, tw], [sg * a3, lw], [sg * a1, lw]];
  [1, -1].forEach(sg => { s += poly(tr, [[sg * a3, -tw], [sg * a4, -tw], [sg * a4, tw], [sg * a3, tw]], 'g'); });
  const R1 = half(1), L1 = half(-1).reverse();
  s += poly(tr, [[-40, -40], [40, -40], ...R1, [40, 40], [-40, 40], ...L1], 'k');
  [a1, a2, a3].forEach(x => { s += line(tr, x, -lw, x, lw, 'b') + line(tr, -x, -lw, -x, lw, 'b'); });
  [a2 - 6, a2 + 6].forEach(x => { s += circle(tr, x, 0, 2.5, 'k') + circle(tr, -x, 0, 2.5, 'k'); });
  s += text(tr.X(0), tr.Y(1), 'TABAN', { size: 3.2, anchor: 'middle', cls: 'mute', ls: 0.6 });
  [[a1 + TRAY.leg / 2, 'dış ayak'], [a2 + TRAY.leg / 2, 'iç ayak']].forEach(([x, t]) => {
    s += text(tr.X(x), tr.Y(-18), t, { size: 2.3, anchor: 'middle', cls: 'mute' }) + text(tr.X(-x), tr.Y(-18), t, { size: 2.3, anchor: 'middle', cls: 'mute' });
  });
  s += text(tr.X(a3 + 4), tr.Y(0), 'tutkal', { size: 2, anchor: 'middle', rot: -90, cls: 'mute' }) + text(tr.X(-a3 - 4), tr.Y(0), 'tutkal', { size: 2, anchor: 'middle', rot: -90, cls: 'mute' });
  const chain = [-a4, -a3, -a2, -a1, a1, a2, a3, a4];
  chain.slice(0, -1).forEach((x, i) => { s += dimH(tr, x, chain[i + 1], -lw, -46); });
  s += dimH(tr, -a4, a4, -40, -54, fmt(2 * a4));
  s += dimV(tr, -40, 40, a1, a4 + 10, '80');
  s += dimV(tr, -lw, lw, a4, a4 + 18, fmt(TRAY.legW));
  s += dimV(tr, -tw, tw, -a4, -a4 - 8, fmt(TRAY.tabW));
  s += text(tr.X(a2), tr.Y(lw + 6), 'Ø5 × 4 (kurdele 7)', { size: 2.3, anchor: 'middle' });
  s += dimH(tr, a2 - 6, a2 + 6, lw, lw + 16, '12');

  // katlanmış hâl
  const fv = view(574, 232, 1);
  s += heading(fv.X(0), 180, 'Tepsi — katlanmış hâl, önden', '1:1');
  s += line(fv, -40, -40, 40, -40, 'h');
  s += text(fv.X(0), fv.Y(-42), 'üstteki tepsinin tabanı ayakların üst kıvrımına oturur', { size: 2.2, anchor: 'middle', cls: 'mute' });
  s += rect(fv, -35, -CAKE.h, CAKE.w, CAKE.h, 'cake') + rect(fv, -25, -CAKE.h - CAKE.deco, 50, CAKE.deco, 'h');
  s += line(fv, -40, 0, 40, 0, 'k');
  [1, -1].forEach(sg => {
    s += line(fv, sg * 40, 0, sg * 40, -TRAY.leg, 'k') + line(fv, sg * 39, -0.6, sg * 39, -TRAY.leg, 'k');
    s += `<path d="M${fv.X(sg * 40)},${fv.Y(-TRAY.leg)} A.5,.5 0 0 ${sg > 0 ? 0 : 1} ${fv.X(sg * 39)},${fv.Y(-TRAY.leg)}" class="k"/>`;
    s += line(fv, sg * 39, -0.6, sg * 31, -0.6, 'k');
  });
  s += dimV(fv, -TRAY.leg, 0, 40, 50, fmt(TRAY.leg)) + dimV(fv, -PITCH, 0, 40, 58, '40 aralık');
  s += dimH(fv, -40, 40, 0, 8, '80') + dimH(fv, -35, 35, 0, 15, '70 pasta');

  /* --- 13 / 14 Yükseltici --- */
  const Y0 = 318;
  const ra = view(30, Y0, 1), rb = view(132, Y0, 1), rp = view(234, Y0, 1);
  s += heading(30, 298, '13 — YÜKSELTİCİ DUVAR A / B · 14 — PLATFORM', '1:1 · 1 mm gri mukavva, kaplı', 'start');
  const sl = 1.2, mid = RISER.w / 2;
  s += poly(ra, [[0, 0], [mid - sl / 2, 0], [mid - sl / 2, RISER.h / 2], [mid + sl / 2, RISER.h / 2], [mid + sl / 2, 0], [RISER.w, 0], [RISER.w, RISER.h], [0, RISER.h]], 'k');
  s += poly(rb, [[0, 0], [RISER.w, 0], [RISER.w, RISER.h], [mid + sl / 2, RISER.h], [mid + sl / 2, RISER.h / 2], [mid - sl / 2, RISER.h / 2], [mid - sl / 2, RISER.h], [0, RISER.h]], 'k');
  s += rect(rp, 0, 0, RISER.plate, RISER.plate, 'k');
  s += text(ra.X(mid), ra.Y(70), 'A', { size: 6, anchor: 'middle', cls: 'mute' }) + text(rb.X(mid), rb.Y(22), 'B', { size: 6, anchor: 'middle', cls: 'mute' });
  s += text(rp.X(42), rp.Y(44), 'PLATFORM', { size: 3.2, anchor: 'middle', cls: 'mute', ls: 0.6 });
  s += dimH(ra, 0, RISER.w, RISER.h, RISER.h + 8) + dimV(ra, 0, RISER.h, RISER.w, RISER.w + 7);
  s += dimV(ra, 0, RISER.h / 2, mid, mid + 10, fmt(RISER.h / 2));
  s += dimH(rb, 0, RISER.w, RISER.h, RISER.h + 8);
  s += text(rb.X(mid), rb.Y(RISER.h + 16), 'yarık genişliği 1,2', { size: 2.3, anchor: 'middle' });
  s += dimH(rp, 0, RISER.plate, RISER.plate, RISER.plate + 12) + dimV(rp, 0, RISER.plate, RISER.plate, RISER.plate + 7);
  s += text(30, Y0 + 116, `A ve B yarıklarından geçirilip + oluşturulur, platform üstüne konur → kalemlik derinliği ${PEN_DEPTH} mm.`, { size: 2.5, cls: 'mute' });
  s += text(30, Y0 + 120.5, 'Teslimatta üç parça düz hâlde sahne kartuşunun Fon katmanı arkasında durur.', { size: 2.5, cls: 'mute' });

  /* --- 9 Sahne taşıyıcı --- */
  const cv = view(358, Y0, 1);
  s += heading(348, 298, '9 — SAHNE TAŞIYICI', '1:1 · 0,5 mm karton', 'start');
  const { w: cw, d: cd, wall, pull } = CARRIER;
  s += `<path d="M${cv.X(-wall)},${cv.Y(0)} L${cv.X(cw + wall)},${cv.Y(0)} L${cv.X(cw + wall)},${cv.Y(cd)} L${cv.X(cw)},${cv.Y(cd)} L${cv.X(cw)},${cv.Y(cd + pull)} L${cv.X(49)},${cv.Y(cd + pull)} A8,8 0 0 0 ${cv.X(33)},${cv.Y(cd + pull)} L${cv.X(0)},${cv.Y(cd + pull)} L${cv.X(0)},${cv.Y(cd)} L${cv.X(-wall)},${cv.Y(cd)} Z" class="k"/>`;
  s += line(cv, 0, 0, 0, cd, 'b') + line(cv, cw, 0, cw, cd, 'b') + line(cv, 0, cd, cw, cd, 'b');
  const slots = LAYERS.map(l => l.z - 3);
  slots.forEach(y => { s += rect(cv, 15, y - 0.4, 11, 0.8, 'k') + rect(cv, 56, y - 0.4, 11, 0.8, 'k'); });
  s += text(cv.X(41), cv.Y(6), 'ÖN', { size: 2.6, anchor: 'middle', cls: 'mute', ls: 0.6 });
  s += text(cv.X(41), cv.Y(cd + 7), 'arka çekme dili', { size: 2.2, anchor: 'middle', cls: 'mute' });
  s += dimH(cv, -wall, 0, 0, -8) + dimH(cv, 0, cw, 0, -8) + dimH(cv, cw, cw + wall, 0, -8);
  [0, ...slots].forEach((y, i, arr) => { if (i) s += dimV(cv, arr[i - 1], y, cw + wall, cw + wall + 8); });
  s += dimV(cv, 0, cd, cw + wall, cw + wall + 16) + dimV(cv, cd, cd + pull, cw, cw + wall + 16);
  s += text(cv.X(41), cv.Y(cd + pull + 8), 'yarıklar 11 × 0,8 · R8 parmak oyuğu', { size: 2.3, anchor: 'middle' });

  /* --- 10 Sahne katmanları --- */
  s += heading(478, 298, '10 — SAHNE KATMANLARI', '1:1 · 4 adet · 350 g/m² karton, lazer kesim', 'start');
  const bottom = Y0 + 88;
  [...LAYERS].reverse().forEach((l, i) => {
    const lx = 478 + i * 90, lv = view(lx, bottom - l.h, 1), H2 = l.h;
    const id = `clip${i}`;
    s += `<clipPath id="${id}"><rect x="${lv.X(0)}" y="${lv.Y(0)}" width="82" height="${H2}"/></clipPath>`;
    s += `<g clip-path="url(#${id})"><path d="${archD(lv, 5, H2 - 84.5, 72, 75)}" class="vw"/></g>`;
    const body = [[82, 0], [82, H2], [67, H2], [67, H2 + 5], [56, H2 + 5], [56, H2], [26, H2], [26, H2 + 5], [15, H2 + 5], [15, H2], [0, H2], [0, 0]];
    if (l.key === 'Fon') s += poly(lv, [[0, 0], ...body], 'k');
    else s += poly(lv, body, 'k', false) + line(lv, 0, 0, 82, 0, 'zarf');
    s += text(lv.X(41), bottom + 12, l.key, { size: 3, anchor: 'middle', weight: 600 });
    s += text(lv.X(41), bottom + 16, `82 × ${l.h} · derinlik ${l.z}`, { size: 2.3, anchor: 'middle', cls: 'mute' });
    s += dimV(lv, 0, H2, 82, 86, fmt(H2));
  });
  s += text(478, bottom + 24, 'Fon dışındaki katmanlarda kırmızı üst kenar zarf (maks.) ölçüdür; asıl kontur o günün sahne illüstrasyonundan gelir.', { size: 2.3, cls: 'mute' });
  s += text(478, bottom + 28, 'Mor kemer: ön yüzden dik bakışta pencereden görünen alan. Ana öğeler bu alanın içinde kalmalı.', { size: 2.3, cls: 'mute' });

  /* --- Montaj + çizgi tipleri --- */
  s += notes(30, 462, 'MONTAJ SIRASI', [
    'Gövde (G1–G6) kaplanır; pencere asetatı (4) G1 iç yüzüne yapıştırılır.',
    'Ara tabla (8) ve dayama çıtası (15) yerleştirilir; mıknatıslar (12) çıtaya ve arka kapıya (11) gömülür.',
    'Sahne katmanları (10) taşıyıcı (9) yarıklarına takılır; yükseltici (13, 14) Fon ile çekme dili arasına yatırılır; kartuş arka kapıdan sürülür.',
    'Gıda gömleği (5) kuleye geçirilir; pastalar tepsilerle (6) alttan üste dizilir; kurdeleler (7) ayak deliklerinden geçirilir.',
    'Kapak (2) takılır, kurdele (3) bağlanır.'
  ]);
  s += notes(30, 500 + 14, 'KALEMLİĞE DÖNÜŞÜM', [
    'Gıda gömleği çıkarılıp atılır.',
    'Arka kapı açılır, yükseltici parçaları alınır; A + B birleştirilip kuleye konur, platform üstüne yerleştirilir.',
    'Kapak ters çevrilip ataşlık olarak kullanılır.'
  ]);
  s += legend(470, 462, [
    ['k', 'Kesim (bıçak / lazer)'], ['b', 'Bigi (katlama)'], ['g', 'Tutkal alanı', 'fill'],
    ['zarf', 'Kontur zarfı (illüstrasyona göre)'], ['vw', 'Pencere görüş alanı'], ['h', 'Görünmeyen / referans']
  ]);

  return svgDoc(W, H, s);
}

writeFileSync(join(OUT, 'pafta-1-genel.svg'), sheet1());
writeFileSync(join(OUT, 'pafta-2-acinimlar.svg'), sheet2());
console.log('yazıldı: pafta-1-genel.svg, pafta-2-acinimlar.svg');
