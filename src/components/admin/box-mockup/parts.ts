import * as THREE from 'three';
import {ease, type Hinge, type Panel, type Point} from '@/lib/packaging/kaleido-dieline';

/** What every box model shares: board panels cut from a dieline and folded on nested pivots, and its textures. */

export type V3 = [number, number, number];
export type Pose = {pos: V3; target: V3};
export type Preset = 'flat' | 'open' | 'closed' | 'top';
export type Inside = 'print' | 'white' | 'kraft';
export type Finish = 'matte' | 'gloss';

// Physical board colours (not UI colours): white-top and kraft liners, the corrugated core seen on cut edges.
export const BOARD = {white: '#f3eee6', kraft: '#b98b5a', print: '#7a1f37', core: '#c29a6b', coreShade: '#5a4330', flute: '#d7b88d', topLiner: '#f6f2ec', cream: '#fbefd9'};
export const RIGHT = Math.PI / 2, DEG = Math.PI / 180, FLUTE_PITCH = 3.4;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** A camera path while a box folds itself: fold progress → pose, eased between the stops. */
export function pathPose(path: [number, V3, V3][], t: number): Pose {
  let i = 0;
  while (i < path.length - 2 && t > path[i + 1][0]) i++;
  const [ta, pa, ga] = path[i], [tb, pb, gb] = path[i + 1], k = ease(clamp01((t - ta) / (tb - ta)));
  return {pos: lerp3(pa, pb, k), target: lerp3(ga, gb, k)};
}

/** What the stage hands a model to build itself in: `scene` the group it adds itself to (the stage's scene, or a group of another model it stands in). */
export type Kit = {scene: THREE.Object3D; aniso: number; paper: THREE.Texture; loader: THREE.TextureLoader};
/** A box as the stage drives it. */
export type Model = {
  /** The box itself: what the camera frames (not parts lowered in from above the view). */
  root: THREE.Object3D;
  /** Settles once the textures needed for a first picture have loaded, or failed to. */
  ready: Promise<unknown>;
  poses: Record<Preset, Pose & {t: number; reveal?: number}>;
  pathPose(t: number): Pose;
  /** Centre of the floor area that takes the box's soft shadows. */
  shadowCentre: V3;
  pose(t: number): void;
  setFinish(mode: Finish): void;
  setInside?(mode: Inside): void;
  setSeparator?(on: boolean): void;
  /** Opens a cover over a hidden message: 0 sealed, 1 open. */
  setReveal?(k: number): void;
  /** Its materials and textures; the stage disposes the geometry. */
  dispose(): void;
};

/** Loads a print texture; resolves `null` if it fails, so a missing print never holds up the picture. */
export function loadTexture(kit: Kit, url: string, setup?: (tex: THREE.Texture) => void) {
  return new Promise<THREE.Texture | null>(resolve => kit.loader.load(url, tex => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = kit.aniso;
    setup?.(tex);
    resolve(tex);
  }, undefined, () => resolve(null)));
}

/* ── Panel geometry: printed outside (group 0), inside (group 1), cut edges (group 2) ── */
/** Where a sheet's dieline points land in the scene (mm), where they fall on its print texture, and its board. */
/** `pivot`: the face the creases turn about, the one on the outside of the fold (0 the underside, thickness the top). */
/** `uv` also gets the middle of the panel the point is on (`within`, u and v), for a print that differs by panel. */
export type Frame = {x(u: number): number; z(v: number): number; uv(u: number, v: number, within?: Point): [number, number]; thickness: number; pivot: number};
function onHinge(p: Point, q: Point, hinges: Hinge[]) {
  return hinges.some(h => {
    if (h.axis === 'line') {
      const du = h.b[0] - h.a[0], dv = h.b[1] - h.a[1], len = Math.hypot(du, dv);
      const off = (r: Point) => Math.abs((r[0] - h.a[0]) * dv - (r[1] - h.a[1]) * du) / len;
      const along = (r: Point) => ((r[0] - h.a[0]) * du + (r[1] - h.a[1]) * dv) / len;
      if (off(p) > .8 || off(q) > .8) return false;
      return Math.min(Math.max(along(p), along(q)), len + 2) - Math.max(Math.min(along(p), along(q)), -2) > .5;
    }
    const i = h.axis === 'u' ? 0 : 1, j = 1 - i;
    if (Math.abs(p[i] - h.at) > .8 || Math.abs(q[i] - h.at) > .8) return false;
    const lo = Math.max(Math.min(p[j], q[j]), h.from - 2), hi = Math.min(Math.max(p[j], q[j]), h.to + 2);
    return hi - lo > .5;
  });
}
/** Splits a triangle (u, v) along its longest side until no side is longer than `max`, keeping its winding. */
function finer(t: Point[], max: number): Point[][] {
  const len = (i: number, j: number) => Math.hypot(t[i][0] - t[j][0], t[i][1] - t[j][1]);
  const [i, j] = ([[0, 1], [1, 2], [2, 0]] as const).reduce((a, b) => len(b[0], b[1]) > len(a[0], a[1]) ? b : a);
  if (len(i, j) <= max) return [t];
  const k = 3 - i - j, m: Point = [(t[i][0] + t[j][0]) / 2, (t[i][1] + t[j][1]) / 2];
  return [...finer([t[i], m, t[k]], max), ...finer([m, t[j], t[k]], max)];
}
export function panelGeometry(poly: Point[], hinges: Hinge[], frame: Frame, holeList: Point[][] = [], bend?: number) {
  let pts = [...poly];
  const vec = (list: Point[]) => list.map(([u, v]) => new THREE.Vector2(u, v));
  if (THREE.ShapeUtils.isClockWise(vec(pts))) pts = pts.reverse();
  // Holes run the other way round, so their cut edges face into the hole.
  const holes = holeList.map(h => THREE.ShapeUtils.isClockWise(vec(h)) ? [...h] : [...h].reverse());
  const tris = THREE.ShapeUtils.triangulateShape(vec(pts), holes.map(vec));
  const corners = [...pts, ...holes.flat()];
  const groups = [0, 1, 2].map(() => ({p: [] as number[], n: [] as number[], uv: [] as number[]}));
  const {x: X, z: Z, thickness: T} = frame;
  const at = ([u, v]: Point, y: number): V3 => [X(u), y, Z(v)];
  const middle = centroid(poly), uv = ([u, v]: Point) => frame.uv(u, v, middle);
  const faces = tris.map(([a, b, c]) => [corners[a], corners[b], corners[c]]).flatMap(t => bend ? finer(t, bend) : [t]);
  for (const [a, b, c] of faces) {
    // Outside face at y = 0 facing −y (counter-clockwise in u,v gives −y); inside face at y = T facing +y.
    for (const k of [a, b, c]) { groups[0].p.push(...at(k, 0)); groups[0].n.push(0, -1, 0); groups[0].uv.push(...uv(k)); }
    for (const k of [a, c, b]) { groups[1].p.push(...at(k, T)); groups[1].n.push(0, 1, 0); groups[1].uv.push(...uv(k)); }
  }
  let run = 0;
  for (const loop of [pts, ...holes]) loop.forEach((p, i) => {
    const q = loop[(i + 1) % loop.length], len = Math.hypot(X(q[0]) - X(p[0]), Z(q[1]) - Z(p[1]));
    if (len < 1e-3) return;
    // Creases get no edge face: they are inside the fold and would flicker against the neighbouring panel.
    if (!onHinge(p, q, hinges)) {
      const dx = (X(q[0]) - X(p[0])) / len, dz = (Z(q[1]) - Z(p[1])) / len;
      const p0 = at(p, 0), q0 = at(q, 0), p1 = at(p, T), q1 = at(q, T), u0 = run / FLUTE_PITCH, u1 = (run + len) / FLUTE_PITCH;
      const quad: [V3, number, number][] = [[p0, u0, 0], [q1, u1, 1], [q0, u1, 0], [p0, u0, 0], [p1, u0, 1], [q1, u1, 1]];
      for (const [pos, uu, vv] of quad) { groups[2].p.push(...pos); groups[2].n.push(dz, 0, -dx); groups[2].uv.push(uu, vv); }
    }
    run += len;
  });
  const geo = new THREE.BufferGeometry(), all = (k: 'p' | 'n' | 'uv') => groups.flatMap(g => g[k]);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(all('p'), 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(all('n'), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(all('uv'), 2));
  let start = 0;
  groups.forEach((g, i) => { const count = g.p.length / 3; geo.addGroup(start, count, i); start += count; });
  return geo;
}
export function centroid(poly: Point[]) {
  let a = 0, cx = 0, cy = 0;
  poly.forEach(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % poly.length], f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  });
  return [cx / (3 * a), cy / (3 * a)] as const;
}

/* ── Panels → nested pivots, one per crease ── */
export type Joint<Key extends string> = {pivot: THREE.Group; holder: THREE.Group; origin: THREE.Vector3; axis: THREE.Vector3; out: THREE.Vector3; key: Key; slide: number};
const up = new THREE.Vector3(0, 1, 0);
export function build<Key extends string>(panel: Panel<Key>, parent: THREE.Object3D, frame: Frame, mats: THREE.Material[], joints: Joint<Key>[]) {
  const hinges = [panel.hinge, ...(panel.children ?? []).map(c => c.hinge)].filter((h): h is Hinge => !!h);
  const mesh = new THREE.Mesh(panelGeometry(panel.poly, hinges, frame, panel.holes, panel.bend), mats);
  mesh.castShadow = mesh.receiveShadow = true;
  let holder: THREE.Object3D = parent;
  if (panel.hinge && panel.key !== 'base') {
    const h = panel.hinge, [cu, cv] = centroid(panel.poly);
    // Pivot on the fold's outside face, so the board wraps the corner without a gap.
    const y = panel.pivot === undefined ? frame.pivot : panel.pivot * frame.thickness;
    let origin: THREE.Vector3, out: THREE.Vector3;
    if (h.axis === 'line') {
      // A slanting crease: out is square to it, toward the panel.
      origin = new THREE.Vector3(frame.x((h.a[0] + h.b[0]) / 2), y, frame.z((h.a[1] + h.b[1]) / 2));
      const along = new THREE.Vector3(frame.x(h.b[0]) - frame.x(h.a[0]), 0, frame.z(h.b[1]) - frame.z(h.a[1])).normalize();
      out = new THREE.Vector3(-along.z, 0, along.x);
      if (out.dot(new THREE.Vector3(frame.x(cu) - origin.x, 0, frame.z(cv) - origin.z)) < 0) out.negate();
    } else {
      const mid = (h.from + h.to) / 2;
      origin = h.axis === 'u' ? new THREE.Vector3(frame.x(h.at), y, frame.z(mid)) : new THREE.Vector3(frame.x(mid), y, frame.z(h.at));
      out = h.axis === 'u' ? new THREE.Vector3(Math.sign(cu - h.at), 0, 0) : new THREE.Vector3(0, 0, Math.sign(cv - h.at));
    }
    const pivot = new THREE.Group(); pivot.position.copy(origin); parent.add(pivot);
    const inner = new THREE.Group(); inner.position.copy(origin).negate(); pivot.add(inner);
    joints.push({pivot, holder: inner, origin, axis: new THREE.Vector3().crossVectors(out, up), out, key: panel.key as Key, slide: panel.slide ?? 0});
    holder = inner;
  }
  holder.add(mesh);
  panel.children?.forEach(child => build(child, holder, frame, mats, joints));
}
export function turn<Key extends string>(j: Joint<Key>, angle: number) {
  j.pivot.quaternion.setFromAxisAngle(j.axis, angle);
  j.pivot.position.copy(j.origin);
  if (j.slide) j.pivot.position.addScaledVector(j.out, j.slide * clamp01(angle / RIGHT));
}

/* ── Textures made in the browser ── */
export function noiseTexture(aniso: number, size = 1024) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!, img = g.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 118 + Math.random() * 20; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
  return tex;
}
/**
 * A cut edge of E-flute board: outer (printed) liner, the wave of the flute, inner liner. Kept faint: the edge is
 * 1.5 mm, a few pixels on screen, and a high-contrast wave there read as a torn, zigzag outline rather than board.
 */
export function fluteTexture(inner: string, aniso: number, outer: string = BOARD.topLiner) {
  const w = 128, h = 48, canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!, top = 7, bottom = h - 7;
  const wave = (x: number) => top + (bottom - top) * (.5 - .5 * Math.cos(x / w * Math.PI * 2));
  g.fillStyle = BOARD.flute; g.fillRect(0, 0, w, h);
  // The hollows on one side of the wave, barely darker.
  g.fillStyle = BOARD.coreShade; g.globalAlpha = .12; g.beginPath(); g.moveTo(0, top);
  for (let x = 0; x <= w; x++) g.lineTo(x, wave(x));
  g.lineTo(w, top); g.closePath(); g.fill();
  g.strokeStyle = BOARD.core; g.globalAlpha = .45; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= w; x++) if (x) g.lineTo(x, wave(x)); else g.moveTo(x, wave(x));
  g.stroke(); g.globalAlpha = 1;
  g.fillStyle = inner; g.fillRect(0, 0, w, top);
  g.fillStyle = outer; g.fillRect(0, bottom, w, h - bottom);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = aniso;
  return tex;
}
/**
 * Gold foil, found in a print by its colour: the warm, saturated, bright gold of the ALTIN VARAK lines, as against
 * the bordo ground and the cream panels. Returns one map for both `metalnessMap` (blue: foil is metal) and
 * `roughnessMap` (green: foil is smoother than the board around it), with the material's metalness at 1 and its
 * roughness the board's. Edges where the gold blends into the ground get partial foil, as the print's own do.
 * Also a glow map, the print's gold alone: metal only shows what it reflects, and in the studio's dim corners foil
 * went olive brown; a little of its own colour keeps it gold from every side, the reflections adding the shine.
 * And a relief (bump) map: the paper's grain, with the foil pressed very slightly into it, as hot-foil stamping does;
 * its edges softened so the dip catches a faint shade rather than a hard line; the foil itself has no grain.
 *
 * With `foilOnly` (a rectangle of the image, fractions across from the left and down from the top) only the gold
 * inside it is foil. Gold elsewhere is printed ink under a raised clear gloss (spot UV): not metal, but smooth, and
 * standing a little proud of the paper; `gloss` is its mask, for the material's clear coat.
 */
/** `raised`: the foil is embossed, standing up from the paper, rather than pressed into it. */
export type FoilArea = {left: number; right: number; top: number; bottom: number; raised?: boolean};
/** How far embossed foil stands above the paper, in relief-map levels. */
const EMBOSS_HEIGHT = 70;
/** How far the raised gloss stands above the paper, in relief-map levels. */
const GLOSS_HEIGHT = 46;
/** The gloss's roughness: smoother than the foil. */
const GLOSS_ROUGHNESS = .12;
export const FOIL_ROUGHNESS = .3;
/** How far the foil dips below the paper, in relief-map levels (of 255); the paper's grain spans 16. */
const FOIL_DEPTH = 90;
export function foilTexture(image: CanvasImageSource & {width: number; height: number}, aniso: number, size = 2048, foilOnly?: FoilArea) {
  const w = Math.min(size, image.width), h = Math.round(w * image.height / image.width);
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', {willReadFrequently: true})!;
  g.drawImage(image, 0, 0, w, h);
  const img = g.getImageData(0, 0, w, h), d = img.data, glow = g.createImageData(w, h), e = glow.data, mask = g.createImageData(w, h), m = mask.data;
  const ramp = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
  const smooth = Math.round(255 * FOIL_ROUGHNESS), glossy = Math.round(255 * GLOSS_ROUGHNESS);
  const isFoil = (i: number) => {
    if (!foilOnly) return true;
    const x = (i / 4) % w / w, y = Math.floor(i / 4 / w) / h;
    return x >= foilOnly.left && x <= foilOnly.right && y >= foilOnly.top && y <= foilOnly.bottom;
  };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gr = d[i + 1] / 255, b = d[i + 2] / 255;
    const max = Math.max(r, gr, b), min = Math.min(r, gr, b), chroma = max - min;
    let foil = 0;
    if (chroma > 0 && max === r && gr >= b) {
      const hue = 60 * (gr - b) / chroma; // 0–60°: red to yellow
      foil = ramp(hue, 12, 26) * ramp(chroma / max, .28, .42) * ramp(max, .45, .62);
    }
    if (!isFoil(i)) {
      // Ink under gloss: red channel of the mask, smooth, not metal, no glow of its own.
      m[i] = foil * 255; m[i + 1] = m[i + 2] = 0; m[i + 3] = 255;
      e[i] = e[i + 1] = e[i + 2] = 0; e[i + 3] = 255;
      d[i] = 0; d[i + 1] = Math.round(255 - foil * (255 - glossy)); d[i + 2] = 0; d[i + 3] = 255;
      continue;
    }
    m[i] = 0; m[i + 1] = m[i + 2] = foil * 255; m[i + 3] = 255;
    e[i] = d[i] * foil; e[i + 1] = d[i + 1] * foil; e[i + 2] = d[i + 2] * foil; e[i + 3] = 255;
    d[i] = 0; d[i + 1] = Math.round(255 - foil * (255 - smooth)); d[i + 2] = Math.round(foil * 255); d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const glowCanvas = document.createElement('canvas'); glowCanvas.width = w; glowCanvas.height = h;
  glowCanvas.getContext('2d')!.putImageData(glow, 0, 0);
  // The relief: the foil mask (green) and the gloss mask (red) softened by a blur, the foil pressed into a light
  // ground with the paper's grain, the gloss raised above it.
  const maskCanvas = document.createElement('canvas'); maskCanvas.width = w; maskCanvas.height = h;
  maskCanvas.getContext('2d')!.putImageData(mask, 0, 0);
  const reliefCanvas = document.createElement('canvas'); reliefCanvas.width = w; reliefCanvas.height = h;
  const rg = reliefCanvas.getContext('2d', {willReadFrequently: true})!;
  rg.filter = `blur(${(w / 2048 * 1.4).toFixed(2)}px)`; rg.drawImage(maskCanvas, 0, 0); rg.filter = 'none';
  const relief = rg.getImageData(0, 0, w, h), q = relief.data;
  const glossMask = foilOnly ? g.createImageData(w, h) : null, k = glossMask?.data;
  for (let i = 0; i < q.length; i += 4) {
    // The foil and the gloss are smooth: no grain on them.
    const foil = q[i + 1] / 255, gloss = q[i] / 255, flat = Math.max(foil, gloss);
    if (k) { k[i] = k[i + 1] = k[i + 2] = m[i]; k[i + 3] = 255; }
    q[i] = q[i + 1] = q[i + 2] = 160 + Math.random() * 16 * (1 - flat) + foil * (foilOnly?.raised ? EMBOSS_HEIGHT : -FOIL_DEPTH) + gloss * GLOSS_HEIGHT; q[i + 3] = 255;
  }
  rg.putImageData(relief, 0, 0);
  const surface = new THREE.CanvasTexture(canvas), shine = new THREE.CanvasTexture(glowCanvas), dip = new THREE.CanvasTexture(reliefCanvas);
  surface.anisotropy = shine.anisotropy = dip.anisotropy = aniso;
  shine.colorSpace = THREE.SRGBColorSpace;
  let gloss: THREE.CanvasTexture | undefined;
  if (glossMask) {
    const glossCanvas = document.createElement('canvas'); glossCanvas.width = w; glossCanvas.height = h;
    glossCanvas.getContext('2d')!.putImageData(glossMask, 0, 0);
    gloss = new THREE.CanvasTexture(glossCanvas); gloss.anisotropy = aniso;
  }
  return {surface, glow: shine, relief: dip, gloss};
}
/** Lets a material show the foil in its print: metal where the map says so, board everywhere else. */
export function applyFoil(material: THREE.MeshStandardMaterial, foil: {surface: THREE.Texture; glow: THREE.Texture; relief: THREE.Texture; gloss?: THREE.Texture}) {
  material.metalnessMap = material.roughnessMap = foil.surface; material.metalness = 1;
  // The raised gloss: a clear coat only where it is printed, mirror smooth.
  if (foil.gloss && material instanceof THREE.MeshPhysicalMaterial) {
    material.clearcoat = 1; material.clearcoatMap = foil.gloss; material.clearcoatRoughness = .04;
  }
  // The relief carries the paper's grain too: it takes the place of the shared paper bump.
  material.bumpMap = foil.relief; material.bumpScale = .9;
  material.emissiveMap = foil.glow; material.emissive.set(0xffffff); material.emissiveIntensity = .32;
  // Foil reflects far more of the studio than the board's dim environment light gives it: brighten what the metal
  // mirrors (only there; metalness is 0 on the board), so it flashes as the view turns.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\n\treflectedLight.indirectSpecular *= 1.0 + 2.6 * metalnessFactor;');
  };
  material.needsUpdate = true;
}
