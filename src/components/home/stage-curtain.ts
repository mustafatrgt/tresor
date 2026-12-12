/*
 * Sahne perdesi — gerçek zamanlı kumaş benzetimi (ana sayfa karşılama alanı).
 *
 * Her perde kanadı bir parçacık ızgarasıdır. Üst sıra raydaki taşıyıcılara bağlıdır ve yalnızca o sıra
 * "yönetilir": perde çekildikçe taşıyıcılar dış kenara doğru birbirine yığılır, aralarındaki kumaş da
 * boyu değişmeden dalga dalga katlanır. Geri kalan her şey (alt ucun geriden gelmesi, sallanma, durulma,
 * fareyle itilme) yerçekimi + uzama kısıtlarıyla hesaplanır; hazır animasyon eğrisi yoktur.
 *
 * Dünya birimleri: sahnenin yüksekliği 1, genişliği "aspect". y yukarı, z izleyiciye doğrudur.
 * Bu dosya React'ten bağımsızdır; DOM durumunu (data-state vb.) hero-stage.tsx yönetir.
 * Kaynak prototip: design/hero-perde-kumas.html
 */
import {CLOTH_FRAGMENT, CLOTH_VERTEX, LIGHT_FRAGMENT, LIGHT_VERTEX, SWAG_FOLDS} from './stage-shaders';

const TAU = Math.PI * 2;

const CFG = {
  fullness: 1.9,       // kumaş, kapalı perdenin kapladığı genişliğin kaç katı (dolgunluk)
  gather: 0.2,         // açık perdenin, kapalı genişliğe oranı
  pleatWidth: 0.07,    // kapalıyken bir ince pilinin genişliği (dünya birimi)
  foldWidth: 0.14,     // kapalıyken iki taşıyıcı arası; perde toplanınca her aralık tek bir büyük kat olur
  columnsPerPleat: 7,
  ripple: 0.25,        // toplanmış kumaşta ince pililerden kalan iz (0–1)
  maxRows: 38,
  length: 0.972,       // perde boyu; ray y = 1'de, etek zeminin hemen üstünde
  gravity: 3.2,
  step: 1 / 60,        // sabit benzetim adımı (sn)
  damping: 0.972,      // adım başına hız sönümü
  iterations: 4,
  openDelay: 0.7,      // perde karanlıktan belirdikten sonra açılmaya başlar
  openDuration: 2.0,
  breeze: 0.02,        // açık perdenin sürekli salınımı: etekteki genlik, sahne yüksekliğinin %2'si
  cameraDistance: 3.2
} as const;

type Rgb = [number, number, number];

interface Panel {
  side: -1 | 1; outer: number; span: number; folds: number; K: number; shape: Shape;
  nx: number; ny: number; n: number; rh: number; dy: number;
  pos: Float32Array; prev: Float32Array; zBias: number; maxV2: number; base: number;
  /** Kısıtlar: uçlar, serbest boy, tür (0 eşitlik, 1 en az, 2 en çok) ve sertlik. */
  ca: Int32Array; cb: Int32Array; cr: Float32Array; ct: Uint8Array; ck: Float32Array; m: number;
}

interface Pointer { x: number; y: number; vx: number; vy: number; speed: number; activeUntil: number }

export interface StageImage {
  src: string;
  /** Kırpılırken korunacak nokta, 0–1 (object-position gibi: x soldan, y üstten). */
  focusX?: number;
  focusY?: number;
}

export interface StageCurtainOptions {
  /** Sahnenin tamamını kaplayan öğe; ölçüler ve renk tokenleri buradan okunur. */
  root: HTMLElement;
  cloth: HTMLCanvasElement;
  light: HTMLCanvasElement;
  /** Yüksekliği farbalanın (üst perde) yüksekliğini veren ölçü öğesi. */
  valance: HTMLElement;
  image?: StageImage;
  /** İlk kare çizildiğinde bir kez çağrılır. */
  onReady?: () => void;
  /** WebGL bağlamı sonradan kaybedilirse çağrılır; içerik perdesiz gösterilmelidir. */
  onLost?: () => void;
}

export interface StageCurtain {
  /** Perde kapalı başlar ve açılır. */
  play(): void;
  /** Açık ve durulmuş hâli gösterir (animasyonsuz). */
  showOpen(): void;
  /** Açılmakta olan perdeyi hızla sona götürür. */
  finish(): void;
  destroy(): void;
}

const ease = (p: number) => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
/** Ray yolculuğu: yumuşak kalkış ve duruş (beşinci derece). Tepe hız ve ivme düşük kalır, etek daha az savrulur. */
const glide = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- İki ölçekli kıvrım: ince pililer + taşıyıcılar arasındaki büyük katlar ----------
// Kumaş raya taşıyıcılarla asılıdır. İki taşıyıcı arasında kapalıyken M ince pili durur; perde toplanıp aralık
// daraldıkça kumaş öne-arkaya tek bir büyük kat yapar, ince pililer bu katın içinde silinir. Böylece kapalı perde
// sık pilili, toplanmış perde az ve geniş katlı görünür. Üst kenarın biçimi z(u) = ac·sin(2πu) + af·sin(2πMu);
// kumaş boyu sabit kalsın diye ac, aralığın genişliğine göre çözülür.
interface Shape {
  /** Eğrinin parça sayısı ve iki dalganın örnekleri. */
  N: number; sinC: Float32Array; sinF: Float32Array;
  /** Kapalı aralık genişliği 1 iken: ince pili genliği ve sıkışmanın kareköküne göre büyük kat genliği. */
  fine: number; coarse: Float32Array;
  /** Çalışma alanı: bir aralığın anlık derinlik örnekleri. */
  z: Float32Array;
}
const SEG = 24, STEPS = 64, shapes = new Map<number, Shape>();
/** İnce pililerin, sıkışma (0 kapalı, 1 tam toplanmış) ilerledikçe kalan payı. */
const fade = (c: number) => 1 - (1 - CFG.ripple) * smooth(0, 0.8, c);
function shapeFor(M: number): Shape {
  const known = shapes.get(M);
  if (known) return known;
  const N = SEG * M, sinC = new Float32Array(N + 1), sinF = new Float32Array(N + 1);
  for (let n = 0; n <= N; n++) { sinC[n] = Math.sin(TAU * n / N); sinF[n] = Math.sin(TAU * M * n / N); }
  // Kapalı genişliği 1 olan aralıkta üst kenarın boyu; s: aralığın kapalı genişliğe oranı.
  const arc = (s: number, ac: number, af: number) => {
    let sum = 0, z0 = 0;
    for (let n = 1; n <= N; n++) { const z = ac * sinC[n] + af * sinF[n]; sum += Math.hypot(s / N, z - z0); z0 = z; }
    return sum;
  };
  const solve = (length: (amplitude: number) => number) => {
    let lo = 0, hi = 4;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (length(mid) < CFG.fullness) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  const fine = solve(a => arc(1, 0, a)), coarse = new Float32Array(STEPS);
  // Tablo sıkışmanın kareköküyle örneklenir: büyük katın genliği başlangıçta kareköke benzer büyür.
  for (let i = 1; i < STEPS; i++) { const t = i / (STEPS - 1), af = fine * fade(t * t); coarse[i] = solve(a => arc(1 - (1 - CFG.gather) * t * t, a, af)); }
  const shape: Shape = {N, sinC, sinF, fine, coarse, z: new Float32Array(N + 1)};
  shapes.set(M, shape);
  return shape;
}

// ---------- Kanat ----------
function makePanel(side: -1 | 1, aspect: number): Panel {
  const outer = aspect / 2 + 0.02;            // dış kenar ekranın biraz dışında
  const span = outer + 0.008;                 // kapalıyken ortayı biraz geçer; iki kanat üst üste biner
  const folds = Math.max(2, Math.round(span / CFG.foldWidth));                        // taşıyıcı aralığı sayısı = toplanınca görülen kat sayısı
  const M = Math.max(2, Math.min(4, Math.round(span / (folds * CFG.pleatWidth))));    // her aralıktaki ince pili sayısı
  const K = M * CFG.columnsPerPleat, nx = folds * K + 1, rh = CFG.fullness * span / (folds * K);
  const ny = Math.max(24, Math.min(CFG.maxRows, Math.round(CFG.length / rh) + 1)), dy = CFG.length / (ny - 1);
  const n = nx * ny;

  // Kısıtlar, yukarıdan aşağı sırayla: düzeltmeler tek geçişte etek ucuna kadar yayılır.
  const A: number[] = [], B: number[] = [], R: number[] = [], T: number[] = [], S: number[] = [];
  const add = (a: number, b: number, rest: number, type: number, stiff: number) => { A.push(a); B.push(b); R.push(rest); T.push(type); S.push(stiff); };
  const diag = Math.hypot(rh, dy), id = (c: number, r: number) => r * nx + c;
  for (let r = 1; r < ny; r++) {
    for (let c = 0; c < nx; c++) {
      add(id(c, r - 1), id(c, r), dy, 0, 1);                                  // çözgü (dikey iplik)
      add(id(c, 0), id(c, r), r * dy * 1.002, 2, 1);                           // raya bağ: kumaş uzamaz
      if (r > 1) add(id(c, r - 2), id(c, r), dy * 2, 0, 0.3);                  // dökümün dikliği
    }
    for (let c = 0; c < nx - 1; c++) {
      add(id(c, r), id(c + 1, r), rh, 0, 1);                                   // atkı (yatay iplik)
      add(id(c, r - 1), id(c + 1, r), diag, 0, 0.5);                           // verev
      add(id(c + 1, r - 1), id(c, r), diag, 0, 0.5);
      if (c < nx - 2) add(id(c, r), id(c + 2, r), rh * 1.15, 1, 0.5);          // keskin kırışmayı önler
    }
  }
  return {
    side, outer, span, folds, K, shape: shapeFor(M), nx, ny, n, rh, dy,
    pos: new Float32Array(n * 3), prev: new Float32Array(n * 3), zBias: side * 0.006, maxV2: 0, base: 0,
    ca: Int32Array.from(A), cb: Int32Array.from(B), cr: Float32Array.from(R), ct: Uint8Array.from(T), ck: Float32Array.from(S), m: A.length
  };
}

/** Üst sırayı yerleştirir. lead: öndeki taşıyıcının dış kenardan uzaklığı (span = kapalı, gather·span = açık). */
function placeTop(P: Panel, lead: number): void {
  const {folds, K, span, pos, side, outer, shape} = P, {N, sinC, sinF, z} = shape, closed = span / folds, minGap = CFG.gather * closed;
  const put = (i: number, q: number, depth: number) => { pos[i * 3] = side * (outer - q); pos[i * 3 + 1] = 1; pos[i * 3 + 2] = depth + P.zBias; };
  for (let j = 0; j < folds; j++) {
    // Taşıyıcı, önündeki ona dayanana kadar yerinde durur: yığılma ortadan dışa doğru ilerler.
    const q0 = Math.min(j * closed, lead - (folds - j) * minGap);
    const q1 = Math.min((j + 1) * closed, lead - (folds - j - 1) * minGap);
    const D = q1 - q0, c = Math.min(1, Math.max(0, (1 - D / closed) / (1 - CFG.gather)));
    const at = Math.sqrt(c) * (STEPS - 1), i0 = Math.min(STEPS - 2, Math.floor(at));
    const ac = (shape.coarse[i0] + (shape.coarse[i0 + 1] - shape.coarse[i0]) * (at - i0)) * closed, af = shape.fine * fade(c) * closed;
    let total = 0;
    for (let n = 0; n <= N; n++) { z[n] = ac * sinC[n] + af * sinF[n]; if (n) total += Math.hypot(D / N, z[n] - z[n - 1]); }
    put(j * K, q0, 0);
    // Parçacıklar eğri boyunca eşit kumaş aralığıyla dizilir.
    let k = 1, acc = 0;
    const stepLen = total / K;
    for (let n = 0; n < N && k < K; n++) {
      const dz = z[n + 1] - z[n], len = Math.hypot(D / N, dz);
      while (k < K && acc + len >= stepLen * k) { const f = (stepLen * k - acc) / len; put(j * K + k, q0 + (n + f) / N * D, z[n] + f * dz); k++; }
      acc += len;
    }
  }
  put(folds * K, lead, 0);
}

/** Gövdeyi üst sıranın altına düz asar; bu aynı zamanda kumaşın denge hâlidir. */
function hang(P: Panel): void {
  const {nx, ny, pos, prev, dy} = P;
  for (let r = 1; r < ny; r++) for (let c = 0; c < nx; c++) { const i = (r * nx + c) * 3, t = c * 3; pos[i] = pos[t]; pos[i + 1] = 1 - r * dy; pos[i + 2] = pos[t + 2]; }
  prev.set(pos);
}

function step(P: Panel, dt: number, time: number, wind: number, pointer: Pointer): void {
  const {pos, prev, nx, n} = P, dt2 = dt * dt, damp = CFG.damping, g = -CFG.gravity * dt2;
  const reach = 0.13, reach2 = reach * reach, push = pointer.activeUntil > time;
  let maxV2 = 0;
  for (let p = nx; p < n; p++) {
    const i = p * 3, x = pos[i], y = pos[i + 1], z = pos[i + 2];
    const vx = (x - prev[i]) * damp, vy = (y - prev[i + 1]) * damp, vz = (z - prev[i + 2]) * damp;
    const v2 = vx * vx + vy * vy + vz * vz;
    if (v2 > maxV2) maxV2 = v2;
    // Hafif hava akımı: perde durulduktan sonra da "nefes alır".
    const gust = wind * (0.6 * Math.sin(time * 1.1 + x * 2.3 + y * 1.7) + 0.4 * Math.sin(time * 0.63 + x * 4.1 - y * 0.9));
    let ax = gust * 0.15, ay = 0, az = gust;
    if (push) {
      const dx = x - pointer.x, dyy = y - pointer.y, d2 = dx * dx + dyy * dyy;
      if (d2 < reach2) { let f = 1 - d2 / reach2; f *= f; ax += pointer.vx * 5.2 * f; ay += pointer.vy * 1.9 * f; az -= pointer.speed * 3 * f; }
    }
    prev[i] = x; prev[i + 1] = y; prev[i + 2] = z;
    pos[i] = x + vx + ax * dt2; pos[i + 1] = y + vy + g + ay * dt2; pos[i + 2] = z + vz + az * dt2;
  }
  P.maxV2 = maxV2 / dt2;
  const {ca, cb, cr, ct, ck, m} = P;
  for (let it = 0; it < CFG.iterations; it++) {
    for (let c = 0; c < m; c++) {
      const ia = ca[c], ib = cb[c], a = ia * 3, b = ib * 3;
      const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
      const d2 = dx * dx + dy * dy + dz * dz, rest = cr[c], type = ct[c];
      if (type === 1) { if (d2 >= rest * rest) continue; } else if (type === 2) { if (d2 <= rest * rest) continue; }
      const d = Math.sqrt(d2) || 1e-9, wa = ia < nx ? 0 : 1, wb = ib < nx ? 0 : 1, w = wa + wb;
      if (!w) continue;
      const s = (d - rest) / d * ck[c] / w;
      if (wa) { pos[a] += dx * s; pos[a + 1] += dy * s; pos[a + 2] += dz * s; }
      if (wb) { pos[b] -= dx * s; pos[b + 1] -= dy * s; pos[b + 2] -= dz * s; }
    }
  }
}

/** Köşe verisi: konum(3) + normal(3) + kumaş koordinatı(2). */
function writeVertices(pos: Float32Array, nx: number, ny: number, sign: number, fu: number, fv: number, out: Float32Array, offset: number): void {
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
    const i = (r * nx + c) * 3, l = (r * nx + (c > 0 ? c - 1 : c)) * 3, rr = (r * nx + (c < nx - 1 ? c + 1 : c)) * 3;
    const u = ((r > 0 ? r - 1 : r) * nx + c) * 3, d = ((r < ny - 1 ? r + 1 : r) * nx + c) * 3;
    const ux = pos[rr] - pos[l], uy = pos[rr + 1] - pos[l + 1], uz = pos[rr + 2] - pos[l + 2];
    const vx = pos[d] - pos[u], vy = pos[d + 1] - pos[u + 1], vz = pos[d + 2] - pos[u + 2];
    const o = offset + (r * nx + c) * 8;
    out[o] = pos[i]; out[o + 1] = pos[i + 1]; out[o + 2] = pos[i + 2];
    out[o + 3] = (uy * vz - uz * vy) * sign; out[o + 4] = (uz * vx - ux * vz) * sign; out[o + 5] = (ux * vy - uy * vx) * sign;
    out[o + 6] = c * fu; out[o + 7] = r * fv;
  }
}

function gridIndices(nx: number, ny: number, base: number, out: Uint16Array, offset: number): number {
  let k = offset;
  for (let r = 0; r < ny - 1; r++) for (let c = 0; c < nx - 1; c++) {
    const a = base + r * nx + c, b = a + 1, d = a + nx, e = d + 1;
    out[k++] = a; out[k++] = d; out[k++] = b; out[k++] = b; out[k++] = d; out[k++] = e;
  }
  return k;
}

/**
 * Farbala (üst perde): iki askı noktası arasında sarkan kumaş. Kıvrımlar askı noktalarında toplanır, ortaya doğru
 * derinleşir ve her biri bir üsttekinin altına girer. Alt kenarda şerit ile bükümlü saçak, birleşim yerlerinde
 * pilili sarkıtlar vardır. px: bir CSS pikselinin dünya birimi karşılığı.
 */
function makeValance(aspect: number, height: number, px: number): {vertices: Float32Array; indices: Uint16Array} {
  const count = Math.max(3, Math.round(aspect / (height * 2.5)));
  const U = 41, V = SWAG_FOLDS * 10 + 1, FV = 3, JU = 25, JV = 12;
  const x0 = -aspect / 2 - 0.01, width = (aspect + 0.02) / count, top = 1.004;
  const drop = height * 0.84, fringe = height * 0.17, strand = 3 * px;
  const swagSize = U * V, perSwag = swagSize + U * FV, total = count * perSwag + (count + 1) * JU * JV;
  const vertices = new Float32Array(total * 8);
  const indices = new Uint16Array((count * ((U - 1) * (V - 1) + (U - 1) * (FV - 1)) + (count + 1) * (JU - 1) * (JV - 1)) * 6);
  const swag = new Float32Array(swagSize * 3), strip = new Float32Array(U * FV * 3), tail = new Float32Array(JU * JV * 3);
  // Zincir eğrisi: iki ucundan asılı kumaşın kendi ağırlığıyla aldığı biçim (0 uçlarda, 1 ortada).
  const k = 1.7, sag = (u: number) => (Math.cosh(k) - Math.cosh(k * (2 * Math.min(1, Math.max(0, u)) - 1))) / (Math.cosh(k) - 1);
  let base = 0, index = 0;
  for (let n = 0; n < count; n++) {
    // Elle asılmış kumaş kusursuz olmaz: her dilimin derinliği, ağırlık merkezi ve kıvrım dolgunluğu biraz farklıdır.
    const rnd = (q: number) => { const x = Math.sin((n + 1) * 12.9898 + q * 78.233) * 43758.5453; return x - Math.floor(x); };
    const deep = 1 + (rnd(1) - 0.5) * 0.1, skew = (rnd(2) - 0.5) * 0.14, full = 0.85 + rnd(3) * 0.3;
    // Kıvrım evresi: üstte sık, aşağıda geniş; her kıvrım yol boyunca hafifçe dalgalanır (cetvelle çizilmiş gibi durmasın).
    const phaseOf = (u: number, v: number) => SWAG_FOLDS * Math.pow(v, 0.86)
      + 0.2 * Math.sin(Math.PI * v) * (Math.sin(TAU * (u * 1.3 + rnd(4))) + 0.5 * Math.sin(TAU * (u * 2.9 + rnd(5))));
    for (let r = 0; r < V; r++) for (let c = 0; c < U; c++) {
      const u = c / (U - 1), v = r / (V - 1), i = (r * U + c) * 3;
      const a = sag(u + skew * Math.sin(Math.PI * u) * v);
      const phase = phaseOf(u, v), f = phase % 1, fold = Math.floor(phase);
      const lip = Math.pow(f, 1.3) * (1 - smooth(0.78, 1, f)) * (0.7 + 0.6 * rnd(10 + fold));   // yavaşça kabarır, dudağın altında içe döner
      swag[i] = x0 + (n + u) * width;
      swag[i + 1] = top - drop * deep * v * (0.3 + 0.7 * a) - height * 0.02 * lip * a;
      swag[i + 2] = 0.086 + height * 0.3 * a * (0.25 + 0.75 * v) + height * 0.13 * full * lip * (0.35 + 0.65 * Math.sqrt(a)) * (0.6 + 0.4 * v);
    }
    writeVertices(swag, U, V, -1, 1, 1, vertices, base * 8);
    for (let r = 0; r < V; r++) for (let c = 0; c < U; c++) { const o = (base + r * U + c) * 8; vertices[o + 6] = n + c / (U - 1); vertices[o + 7] = phaseOf(c / (U - 1), r / (V - 1)); }
    index = gridIndices(U, V, base, indices, index); base += swagSize;
    // Saçak: alt kenar boyunca dizili, yerçekimiyle dümdüz aşağı sarkan teller.
    for (let r = 0; r < FV; r++) for (let c = 0; c < U; c++) {
      const e = ((V - 1) * U + c) * 3, i = (r * U + c) * 3, t = r / (FV - 1);
      strip[i] = swag[e]; strip[i + 1] = swag[e + 1] + fringe * (0.12 - 1.12 * t); strip[i + 2] = swag[e + 2] - 0.003;
    }
    writeVertices(strip, U, FV, -1, 1, 1, vertices, base * 8);
    for (let r = 0; r < FV; r++) for (let c = 0; c < U; c++) { const o = (base + r * U + c) * 8; vertices[o + 6] = strip[c * 3] / strand; vertices[o + 7] = 10 + r / (FV - 1); }
    index = gridIndices(U, FV, base, indices, index); base += U * FV;
  }
  // Sarkıtlar: dilimlerin birleştiği yerde, yukarıda toplanıp aşağıya doğru açılan oluklu kumaş.
  const tailWidth = Math.min(width * 0.26, height * 0.7), tailLength = height * 1.12, flutes = 3;
  for (let n = 0; n <= count; n++) {
    for (let r = 0; r < JV; r++) for (let c = 0; c < JU; c++) {
      const u = c / (JU - 1), v = r / (JV - 1), i = (r * JU + c) * 3;
      tail[i] = x0 + n * width + (u - 0.5) * tailWidth * (0.42 + 0.58 * Math.pow(v, 0.85));
      tail[i + 1] = top - tailLength * v * (1 - 0.2 * Math.pow(Math.abs(2 * u - 1), 1.6));
      tail[i + 2] = 0.086 + height * 0.4 + height * 0.075 * Math.cos((u - 0.5) * flutes * TAU) * (0.35 + 0.65 * v);
    }
    writeVertices(tail, JU, JV, -1, 1, 1, vertices, base * 8);
    for (let r = 0; r < JV; r++) for (let c = 0; c < JU; c++) { const o = (base + r * JU + c) * 8; vertices[o + 6] = (c / (JU - 1) - 0.5) * flutes; vertices[o + 7] = 20 + r / (JV - 1); }
    index = gridIndices(JU, JV, base, indices, index); base += JU * JV;
  }
  return {vertices, indices};
}

// ---------- WebGL yardımcıları ----------
function link(gl: WebGLRenderingContext, vertex: string, fragment: string, attributes: string[]): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('shader');
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  attributes.forEach((name, location) => gl.bindAttribLocation(program, location, name));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program');
  return program;
}

function locate<Name extends string>(gl: WebGLRenderingContext, program: WebGLProgram, names: readonly Name[]): Record<Name, WebGLUniformLocation | null> {
  const out = {} as Record<Name, WebGLUniformLocation | null>;
  for (const name of names) out[name] = gl.getUniformLocation(program, name);
  return out;
}

/** Renkler tasarım tokenlerinden okunur; kodda renk değeri yoktur. */
function tokenReader(root: HTMLElement): {read: (token: string) => Rgb; done: () => void} {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  root.appendChild(probe);
  return {
    read(token) {
      probe.style.color = `var(${token})`;
      const value = getComputedStyle(probe).color, parts = (value.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).slice(0, 3).map(Number);
      const scale = value.startsWith('rgb') ? 255 : 1;   // rgb(91, 38, 57) ya da color(srgb 0.36 0.15 0.22)
      return [(parts[0] ?? 0) / scale, (parts[1] ?? 0) / scale, (parts[2] ?? 0) / scale];
    },
    done: () => probe.remove()
  };
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scaled = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];

const CLOTH_UNIFORMS = ['uAspect', 'uDist', 'uCam', 'uOpen', 'uKind', 'uValance', 'uLength', 'uPx', 'uTime', 'uSway', 'uBreeze', 'cBase', 'cDeep', 'cSheen', 'cTrim', 'cTrimBright', 'cTrimDeep', 'cLamp'] as const;
const LIGHT_UNIFORMS = ['uAspect', 'uLight', 'uTime', 'uImage', 'uImageOn', 'uImageAspect', 'uFocus', 'uSpot', 'cDeep', 'cBordo', 'cRose', 'cGold', 'cCream'] as const;

/** Sahneyi kurar. WebGL kullanılamıyorsa null döner; içerik o zaman perdesiz gösterilmelidir. */
export function createStageCurtain({root, cloth, light, valance, image, onReady, onLost}: StageCurtainOptions): StageCurtain | null {
  const context = cloth.getContext('webgl', {alpha: true, antialias: true, premultipliedAlpha: true});
  if (!context || context.isContextLost()) return null;
  const gl: WebGLRenderingContext = context;

  const tokens = tokenReader(root);
  let program: WebGLProgram, uniforms: Record<(typeof CLOTH_UNIFORMS)[number], WebGLUniformLocation | null>;
  let clothVbo: WebGLBuffer, clothIbo: WebGLBuffer, valanceVbo: WebGLBuffer, valanceIbo: WebGLBuffer;
  // Işık ayrı ve hafif bir tuvaldedir; kurulamazsa perde yine çalışır, sahne CSS zeminiyle kalır.
  let lg: WebGLRenderingContext | null = null, lightProgram: WebGLProgram | null = null;
  let lightUniforms: Record<(typeof LIGHT_UNIFORMS)[number], WebGLUniformLocation | null> | null = null;
  let lightVbo: WebGLBuffer | null = null, texture: WebGLTexture | null = null;
  try {
    program = link(gl, CLOTH_VERTEX, CLOTH_FRAGMENT, ['aPos', 'aN', 'aF']);
    gl.useProgram(program);
    uniforms = locate(gl, program, CLOTH_UNIFORMS);
    const bordo = tokens.read('--color-bordo'), deep = tokens.read('--color-bordo-deep'), rose = tokens.read('--color-bordo-light'), cream = tokens.read('--color-cream');
    gl.uniform3fv(uniforms.cBase, mix(bordo, rose, 0.4)); gl.uniform3fv(uniforms.cDeep, scaled(deep, 0.42));
    gl.uniform3fv(uniforms.cSheen, mix(rose, cream, 0.32)); gl.uniform3fv(uniforms.cLamp, tokens.read('--color-gold'));
    // Saçak, şerit ve kordon: perdenin kendi renginden bir ton koyu, ton üstü ton.
    gl.uniform3fv(uniforms.cTrimDeep, scaled(deep, 0.7)); gl.uniform3fv(uniforms.cTrim, mix(deep, bordo, 0.6)); gl.uniform3fv(uniforms.cTrimBright, mix(bordo, rose, 0.35));
    gl.uniform1f(uniforms.uDist, CFG.cameraDistance); gl.uniform3f(uniforms.uCam, 0, 0.5, CFG.cameraDistance); gl.uniform1f(uniforms.uLength, CFG.length);
    clothVbo = gl.createBuffer(); clothIbo = gl.createBuffer(); valanceVbo = gl.createBuffer(); valanceIbo = gl.createBuffer();
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);

    try {
      lg = light.getContext('webgl', {alpha: false, antialias: false});
      if (!lg) throw new Error('light');
      lightProgram = link(lg, LIGHT_VERTEX, LIGHT_FRAGMENT, ['aPos']);
      lg.useProgram(lightProgram);
      lightUniforms = locate(lg, lightProgram, LIGHT_UNIFORMS);
      lg.uniform3fv(lightUniforms.cDeep, deep); lg.uniform3fv(lightUniforms.cBordo, bordo); lg.uniform3fv(lightUniforms.cRose, rose);
      lg.uniform3fv(lightUniforms.cGold, tokens.read('--color-gold-bright')); lg.uniform3fv(lightUniforms.cCream, cream);
      lg.uniform1f(lightUniforms.uImageOn, 0); lg.uniform1f(lightUniforms.uImageAspect, 1); lg.uniform2f(lightUniforms.uFocus, 0.5, 0.5);
      lightVbo = lg.createBuffer();
      lg.bindBuffer(lg.ARRAY_BUFFER, lightVbo); lg.bufferData(lg.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), lg.STATIC_DRAW);
      lg.enableVertexAttribArray(0); lg.vertexAttribPointer(0, 2, lg.FLOAT, false, 0, 0);
      light.style.display = '';
    } catch {
      lg = null; lightProgram = null; lightUniforms = null;
      light.style.display = 'none';
    }
  } catch {
    tokens.done();
    return null;
  }
  tokens.done();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new AbortController(), {signal} = listeners;
  const pointer: Pointer = {x: 0, y: 0, vx: 0, vy: 0, speed: 0, activeUntil: 0};
  const bindLayout = () => { gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24); };

  // ---------- Sahne durumu ----------
  let panels: Panel[] = [], clothVertices = new Float32Array(0), clothIndexCount = 0, valanceIndexCount = 0;
  let aspect = 1, builtWidth = 0, builtHeight = 0;
  let raw = 0, rate = 0, startAt = Infinity, openGlow = 0;      // raw: açılma ilerlemesi (0–1)
  let stageLight = 0, sway = 0, wind = 0;                       // ışık ayarı, farbalanın salınım genliği, hava akımı
  let simTime = 0, lastFrame = 0, budget = 0, frame = 0, quiet = 0, lastTouch = -1e9;
  // Sürekli salınım fizikle değil, köşe gölgelendiricisinde hesaplanır: benzetim uyurken işlemciye yük bindirmez,
  // yalnızca çizim sürer. clock duvar saatidir (benzetim uyurken de ilerler); dirty, kumaş konumları değişti mi.
  // Dokunmatik cihazlarda boştaki çizim saniyede 30 kareyle sınırlıdır; yavaş salınımda fark görünmez.
  let clock = 0, breeze = 0, dirty = true;
  const idleStep = matchMedia('(pointer: coarse)').matches ? 1 / 30 : 1 / 60;
  const breezeTarget = () => (reduced.matches ? 0 : ease(raw));
  let visible = true, alive = true, ready = false, resizeTimer = 0;
  const leadOf = (P: Panel) => P.span * (1 - (1 - CFG.gather) * glide(raw));

  function build(): void {
    const rect = root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    builtWidth = rect.width; builtHeight = rect.height;
    aspect = rect.width / rect.height;
    cloth.width = Math.round(rect.width * dpr); cloth.height = Math.round(rect.height * dpr);
    gl.viewport(0, 0, cloth.width, cloth.height); gl.uniform1f(uniforms.uAspect, aspect);
    if (lg && lightUniforms) {
      light.width = Math.round(rect.width); light.height = Math.round(rect.height);   // ışık yumuşaktır; CSS pikseli çözünürlüğü yeter
      lg.viewport(0, 0, light.width, light.height); lg.uniform1f(lightUniforms.uAspect, aspect);
      // Spotun hedefi: sahnedeki [data-stage-spot] öğesi. Konumu sahne birimlerine çevrilir (x: merkez, y: taban,
      // w: yarı genişlik); öğe yoksa spot kapalıdır.
      const target = root.querySelector<HTMLElement>('[data-stage-spot]')?.getBoundingClientRect();
      if (target && target.width > 0) {
        lg.uniform4f(lightUniforms.uSpot, ((target.left + target.width / 2 - rect.left) / rect.width - 0.5) * aspect,
          1 - (target.bottom - rect.top) / rect.height, 0, target.width / 2 / rect.height);
      } else lg.uniform4f(lightUniforms.uSpot, 0, 0, 0, 0);
    }
    const valanceHeight = valance.offsetHeight / rect.height, px = 1 / rect.height;
    gl.uniform1f(uniforms.uValance, valanceHeight); gl.uniform1f(uniforms.uPx, px);

    panels = [makePanel(-1, aspect), makePanel(1, aspect)];
    // Ön ısıtma yok: üst sıranın altına düz asılı kumaş zaten denge hâlidir; sayfa açılışını bekletmez.
    for (const P of panels) { placeTop(P, leadOf(P)); hang(P); }

    const total = panels.reduce((sum, P) => sum + P.n, 0);
    clothVertices = new Float32Array(total * 8);
    const indices = new Uint16Array(panels.reduce((sum, P) => sum + (P.nx - 1) * (P.ny - 1) * 6, 0));
    let base = 0, k = 0;
    for (const P of panels) { P.base = base; k = gridIndices(P.nx, P.ny, base, indices, k); base += P.n; }
    clothIndexCount = k;
    gl.bindBuffer(gl.ARRAY_BUFFER, clothVbo); gl.bufferData(gl.ARRAY_BUFFER, clothVertices.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, clothIbo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const top = makeValance(aspect, valanceHeight, px);
    valanceIndexCount = top.indices.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, valanceVbo); gl.bufferData(gl.ARRAY_BUFFER, top.vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, valanceIbo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, top.indices, gl.STATIC_DRAW);
    dirty = true;
  }

  function draw(): void {
    if (!alive) return;
    if (lg && lightUniforms) {
      lg.uniform1f(lightUniforms.uLight, stageLight); lg.uniform1f(lightUniforms.uTime, clock);
      lg.drawArrays(lg.TRIANGLE_STRIP, 0, 4);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.uOpen, openGlow); gl.uniform1f(uniforms.uTime, clock); gl.uniform1f(uniforms.uSway, sway);
    gl.uniform1f(uniforms.uBreeze, breeze * CFG.breeze);
    gl.bindBuffer(gl.ARRAY_BUFFER, clothVbo);
    if (dirty) {   // benzetim uyurken kumaş konumları değişmez; yalnızca salınım saati ilerler
      for (const P of panels) writeVertices(P.pos, P.nx, P.ny, P.side, P.rh, P.dy, clothVertices, P.base * 8);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, clothVertices); dirty = false;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, clothIbo); bindLayout();
    gl.uniform1f(uniforms.uKind, 0); gl.drawElements(gl.TRIANGLES, clothIndexCount, gl.UNSIGNED_SHORT, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, valanceVbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, valanceIbo); bindLayout();
    gl.uniform1f(uniforms.uKind, 1); gl.drawElements(gl.TRIANGLES, valanceIndexCount, gl.UNSIGNED_SHORT, 0);
    if (!ready) { ready = true; onReady?.(); }
  }

  function advance(dt: number): void {
    simTime += dt;
    if (simTime >= startAt && raw < 1) raw = Math.min(1, raw + rate * dt);
    openGlow += (ease(raw) - openGlow) * Math.min(1, dt * 3);
    // Gerçek sahnedeki gibi ışıklar perde aralanmadan hemen önce yanar: ilk aralıktan sızan ışık arkadaki
    // sahnenin kendisidir (huzme ve pus dahil). Perde açıldıkça tam güce çıkar; lamba gibi gecikmeyle.
    const warm = simTime >= startAt - 0.6 ? 0.85 : 0;
    const dimmer = Math.min(1, Math.max(0, (ease(raw) - 0.1) / 0.8));
    stageLight += (Math.max(warm, dimmer * dimmer * (3 - 2 * dimmer)) - stageLight) * Math.min(1, dt * (raw > 0.3 ? 1.7 : 2.6));
    // Açıldıktan / dokunulduktan sonra bir süre hafif hava akımı; sonra o da diner.
    const lively = raw > 0 && simTime - Math.max(lastTouch, startAt) < 14;
    wind += ((lively ? 0.15 : 0) - wind) * Math.min(1, dt * 0.8);
    sway += ((wind * 0.008 + (raw > 0 && raw < 1 ? 0.003 : 0)) - sway) * Math.min(1, dt * 1.5);
    for (const P of panels) { if (raw > 0) placeTop(P, leadOf(P)); step(P, dt, simTime, wind, pointer); }
    dirty = true;
  }

  function loop(now: number): void {
    frame = 0;
    if (!alive || !visible || document.hidden) return;
    const physics = quiet < 90, elapsed = (now - lastFrame) / 1000 || 0;
    // Benzetim uyurken yalnızca salınım çizilir; dokunmatikte her ikinci kare atlanır.
    if (!physics && elapsed < idleStep * 0.9) { frame = requestAnimationFrame(loop); return; }
    lastFrame = now;
    clock += Math.min(elapsed, 0.1);
    breeze += (breezeTarget() - breeze) * Math.min(1, Math.min(elapsed, 0.1) * 0.6);
    let stepped = false;
    if (physics) {
      budget = Math.min(budget + elapsed, CFG.step * 2);
      while (budget >= CFG.step * 0.999) { advance(CFG.step); budget -= CFG.step; stepped = true; }
    }
    if (stepped || !physics) draw();
    // Her şey durulduğunda benzetim uyur; fare hareketi yeniden uyandırır. Salınım varsa çizim döngüsü sürer.
    const moving = Math.max(panels[0].maxV2, panels[1].maxV2) > 2e-5 || wind > 0.01 || (stageLight < 0.985 && raw >= 1) || (raw > 0 && raw < 1) || simTime < startAt + 0.1;
    if (stepped) quiet = moving ? 0 : quiet + 1;
    if (quiet < 90 || breeze > 1e-3 || breezeTarget() > 0) frame = requestAnimationFrame(loop);
  }
  const wake = () => { quiet = 0; if (alive && !frame) { lastFrame = performance.now(); budget = CFG.step; frame = requestAnimationFrame(loop); } };

  function reset(open: boolean): void {
    raw = open ? 1 : 0; openGlow = raw; stageLight = raw; wind = 0; sway = 0; simTime = 0; lastTouch = -1e9; pointer.activeUntil = 0; budget = 0;
    build();
  }

  // Fon görseli isteğe bağlıdır. Yumuşak yansıma için küçültülmüş kopyalar (mipmap) gerekir; WebGL 1'de bunun için
  // kenarları 2'nin kuvveti olan bir dokuya çizilir, asıl en-boy oranı ayrıca bildirilir.
  if (image && lg && lightUniforms) {
    const picture = new Image();
    picture.decoding = 'async';
    picture.onload = () => {
      if (!alive || !lg || !lightUniforms) return;
      const pot = document.createElement('canvas');
      pot.width = 2048; pot.height = 1024;
      const context = pot.getContext('2d');
      if (!context) return;
      context.drawImage(picture, 0, 0, pot.width, pot.height);
      texture = lg.createTexture();
      lg.bindTexture(lg.TEXTURE_2D, texture); lg.pixelStorei(lg.UNPACK_FLIP_Y_WEBGL, true);
      lg.texImage2D(lg.TEXTURE_2D, 0, lg.RGB, lg.RGB, lg.UNSIGNED_BYTE, pot); lg.generateMipmap(lg.TEXTURE_2D);
      lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_MIN_FILTER, lg.LINEAR_MIPMAP_LINEAR);
      lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_WRAP_S, lg.CLAMP_TO_EDGE); lg.texParameteri(lg.TEXTURE_2D, lg.TEXTURE_WRAP_T, lg.CLAMP_TO_EDGE);
      lg.uniform1i(lightUniforms.uImage, 0); lg.uniform1f(lightUniforms.uImageAspect, picture.naturalWidth / picture.naturalHeight);
      lg.uniform2f(lightUniforms.uFocus, image.focusX ?? 0.5, 1 - (image.focusY ?? 0.5)); lg.uniform1f(lightUniforms.uImageOn, 1);
      if (panels.length) { draw(); wake(); }
    };
    picture.src = image.src;
  }

  // Fare / parmak kumaşı iter: hızıyla orantılı olarak sürükler ve geriye doğru bastırır.
  let px = 0, py = 0, pt = 0;
  root.addEventListener('pointermove', event => {
    if (reduced.matches || !panels.length) return;
    const rect = root.getBoundingClientRect(), now = performance.now();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * aspect, y = 1 - (event.clientY - rect.top) / rect.height;
    const dt = Math.max(0.008, (now - pt) / 1000);
    if (now - pt < 120) {
      const vx = (x - px) / dt, vy = (y - py) / dt;
      pointer.vx += (Math.max(-4, Math.min(4, vx)) - pointer.vx) * 0.5; pointer.vy += (Math.max(-4, Math.min(4, vy)) - pointer.vy) * 0.5;
      pointer.speed = Math.hypot(pointer.vx, pointer.vy); pointer.activeUntil = simTime + 0.12;
      // Yalnızca perdeye değen hareket benzetimi uyandırır.
      const edge = aspect / 2 - Math.abs(x);
      if (edge < aspect * CFG.gather * 0.5 + 0.12 || raw < 1) { lastTouch = simTime; wake(); }
    }
    pointer.x = x; pointer.y = y; px = x; py = y; pt = now;
  }, {signal, passive: true});

  const viewport = new IntersectionObserver(entries => { visible = entries[entries.length - 1].isIntersecting; if (visible) wake(); });
  viewport.observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }, {signal});

  // Sahnenin ölçüsü değişince kumaş yeniden kurulur. Yazı tipi yüklenirken oluşan birkaç piksellik oynama için kurulmaz.
  const sizes = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!alive || !panels.length) return;
      const rect = root.getBoundingClientRect();
      if (Math.abs(rect.width - builtWidth) < 1 && Math.abs(rect.height - builtHeight) / builtHeight < 0.02) {
        // Küçük oynamada kumaş yeniden kurulmaz (perde zıplamasın) ama tuval ölçüsü güncellenir; yoksa çizim
        // eski ölçüden esnetilir ve kıvrımlar hafifçe yamuk görünür.
        if (Math.round(rect.height * Math.min(window.devicePixelRatio || 1, 2)) !== cloth.height) { build(); draw(); wake(); }
        return;
      }
      build(); draw(); wake();
    }, 180);
  });
  sizes.observe(root);

  // Pencere başka yoğunlukta bir ekrana taşınınca (Retina dizüstü ↔ harici monitör) ya da sayfa yakınlaştırılınca
  // piksel yoğunluğu değişir; CSS boyutu aynı kalabildiği için ResizeObserver bunu görmez. Tuval eski
  // çözünürlükte kalırsa kumaş bulanık, saçak ve kıvrımlar kırık çizgili görünür; burada yeniden kurulur.
  let density: MediaQueryList | null = null;
  const onDensity = () => { if (!alive || !panels.length) return; build(); draw(); wake(); watchDensity(); };
  const watchDensity = () => {
    density?.removeEventListener('change', onDensity);
    density = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    density.addEventListener('change', onDensity, {signal});
  };
  watchDensity();

  cloth.addEventListener('webglcontextlost', event => { event.preventDefault(); if (!alive) return; alive = false; cancelAnimationFrame(frame); onLost?.(); }, {signal});

  return {
    play() {
      if (!alive) return;
      reset(false);
      startAt = CFG.openDelay; rate = 1 / CFG.openDuration;
      draw(); wake();
    },
    showOpen() {
      if (!alive) return;
      reset(true);
      startAt = 0; rate = 0;
      draw(); wake();
    },
    finish() {
      if (!alive || raw >= 1) return;
      startAt = Math.min(startAt, simTime); rate = Math.max(rate, (1 - raw) / 0.55);   // perde hızla çekilir, zıplamaz
      wake();
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(frame); window.clearTimeout(resizeTimer);
      listeners.abort(); viewport.disconnect(); sizes.disconnect();
      // Tuval öğesi yeniden kullanılabilir (aynı bağlam geri verilir); yalnızca bu kurulumun kaynakları bırakılır.
      for (const buffer of [clothVbo, clothIbo, valanceVbo, valanceIbo]) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      if (lg) { lg.deleteBuffer(lightVbo); lg.deleteTexture(texture); lg.deleteProgram(lightProgram); }
    }
  };
}
