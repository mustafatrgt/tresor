import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {HorizontalBlurShader} from 'three/addons/shaders/HorizontalBlurShader.js';
import {VerticalBlurShader} from 'three/addons/shaders/VerticalBlurShader.js';
import {
  BOARD_MM as T, KALEIDO_DIELINE, ORIGIN, PT_MM, SHEET, OPEN_T, ease, flipAt, foldAngles,
  type FoldKey, type Hinge, type Panel, type Point
} from '@/lib/packaging/kaleido-dieline';
import {SEPARATOR_BOARD_MM, SEPARATOR_DIELINE, SEPARATOR_MM, SEPARATOR_OPENINGS, SEPARATOR_ORIGIN, SEPARATOR_SHEET, separatorAt} from '@/lib/packaging/kaleido-separator';
import {PORTION_BOARD_MM, PORTION_DIELINE, PORTION_ORIGIN, PORTION_FOLDED, PORTION_SHEET, portionAt, type PortionKey} from '@/lib/packaging/kaleido-portion';

/**
 * The Kaleido box as a live three.js scene: board panels with real thickness, printed outside and inside, folded
 * along the dieline's creases, lit by a studio environment with soft and contact shadows. Units are millimetres;
 * the base's centre sits on the floor at the origin and the box's front faces −z.
 */

export type Preset = 'flat' | 'open' | 'closed' | 'top';
export type Inside = 'print' | 'white' | 'kraft';
export type Finish = 'matte' | 'gloss';
export type BoxScene = {
  setFold(t: number): void;
  preset(name: Preset): void;
  play(): void;
  setInside(mode: Inside): void;
  setFinish(mode: Finish): void;
  setSpin(on: boolean): void;
  setSeparator(on: boolean): void;
  snapshot(): Promise<Blob | null>;
  dispose(): void;
};
type Options = {
  outsideUrl: string;
  /** Print of the inside, if the box is printed inside; without it the inside starts as white board. */
  insideUrl?: string;
  /** Print of the separator laid inside the box, if the box has one. */
  separatorUrl?: string;
  /** The portion cups set in the separator's openings; shown only with the separator. */
  portionUrl?: string;
  background: string;
  /** Called with the fold progress whenever it changes (slider, preset or play). */
  onFold(t: number): void;
  onReady(): void;
};

// Physical board colours (not UI colours): white-top and kraft liners, the corrugated core seen on cut edges.
const BOARD = {white: '#f3eee6', kraft: '#b98b5a', print: '#7a1f37', core: '#c29a6b', coreShade: '#5a4330', flute: '#d7b88d', topLiner: '#f6f2ec', cream: '#fbefd9'};
const RIGHT = Math.PI / 2, DEG = Math.PI / 180, FLUTE_PITCH = 3.4;
const X = (u: number) => (u - ORIGIN.u) * PT_MM;
const Z = (v: number) => (v - ORIGIN.v) * PT_MM;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
type V3 = [number, number, number];

const POSES: Record<Preset, {t: number; pos: V3; target: V3}> = {
  flat: {t: 0, pos: [0, 2300, -760], target: [0, 0, 40]},
  open: {t: OPEN_T, pos: [700, 700, -1150], target: [0, 140, 40]},
  closed: {t: 1, pos: [470, 360, -640], target: [0, 22, 0]},
  top: {t: 1, pos: [0, 1150, -260], target: [0, 30, 0]}
};
/** The camera's path while the box folds itself (fold progress → pose). */
const PATH: [number, V3, V3][] = [
  [0, [0, 2300, -760], [0, 0, 40]],
  [.13, [300, 1900, -950], [0, 0, 170]],
  [.45, [700, 900, -1000], [0, 90, 120]],
  [.75, [720, 720, -1150], [0, 140, 50]],
  [.86, [700, 700, -1150], [0, 140, 40]],
  [1, [470, 360, -640], [0, 22, 0]]
];
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function pathPose(t: number) {
  let i = 0;
  while (i < PATH.length - 2 && t > PATH[i + 1][0]) i++;
  const [ta, pa, ga] = PATH[i], [tb, pb, gb] = PATH[i + 1], k = ease(clamp01((t - ta) / (tb - ta)));
  return {pos: lerp3(pa, pb, k), target: lerp3(ga, gb, k)};
}

/* ── Panel geometry: printed outside (group 0), inside (group 1), cut edges (group 2) ── */
/** Where a sheet's dieline points land in the scene (mm), where they fall on its print texture, and its board. */
/** `pivot`: the face the creases turn about, the one on the outside of the fold (0 the underside, thickness the top). */
type Frame = {x(u: number): number; z(v: number): number; uv(u: number, v: number): [number, number]; thickness: number; pivot: number};
const BOX_FRAME: Frame = {x: X, z: Z, uv: (u, v) => [u / SHEET.width, v / SHEET.height], thickness: T, pivot: 0};
const SEPARATOR_FRAME: Frame = {
  x: u => (u - SEPARATOR_ORIGIN.u) * PT_MM,
  z: v => (v - SEPARATOR_ORIGIN.v) * PT_MM,
  uv: (u, v) => [(u - SEPARATOR_SHEET.u) / SEPARATOR_SHEET.width, (v - SEPARATOR_SHEET.v) / SEPARATOR_SHEET.height],
  thickness: SEPARATOR_BOARD_MM,
  // Its flaps fold down, away from the print: the print is on the outside of the fold.
  pivot: SEPARATOR_BOARD_MM
};
const PORTION_FRAME: Frame = {
  x: u => (u - PORTION_ORIGIN.u) * PT_MM,
  z: v => (v - PORTION_ORIGIN.v) * PT_MM,
  uv: (u, v) => [(u - PORTION_SHEET.u) / PORTION_SHEET.width, (v - PORTION_SHEET.v) / PORTION_SHEET.height],
  thickness: PORTION_BOARD_MM,
  // Its walls fold up away from the print, as the box's do: the print is on the outside.
  pivot: 0
};
function onHinge(p: Point, q: Point, hinges: Hinge[]) {
  return hinges.some(h => {
    const i = h.axis === 'u' ? 0 : 1, j = 1 - i;
    if (Math.abs(p[i] - h.at) > .8 || Math.abs(q[i] - h.at) > .8) return false;
    const lo = Math.max(Math.min(p[j], q[j]), h.from - 2), hi = Math.min(Math.max(p[j], q[j]), h.to + 2);
    return hi - lo > .5;
  });
}
function panelGeometry(poly: Point[], hinges: Hinge[], frame: Frame, holeList: Point[][] = []) {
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
  const uv = ([u, v]: Point) => frame.uv(u, v);
  for (const [a, b, c] of tris) {
    // Outside face at y = 0 facing −y (counter-clockwise in u,v gives −y); inside face at y = T facing +y.
    for (const k of [a, b, c]) { groups[0].p.push(...at(corners[k], 0)); groups[0].n.push(0, -1, 0); groups[0].uv.push(...uv(corners[k])); }
    for (const k of [a, c, b]) { groups[1].p.push(...at(corners[k], T)); groups[1].n.push(0, 1, 0); groups[1].uv.push(...uv(corners[k])); }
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
function centroid(poly: Point[]) {
  let a = 0, cx = 0, cy = 0;
  poly.forEach(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % poly.length], f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  });
  return [cx / (3 * a), cy / (3 * a)] as const;
}

/* ── Textures made in the browser ── */
function noiseTexture(aniso: number, size = 1024) {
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
function fluteTexture(inner: string, aniso: number, outer: string = BOARD.topLiner) {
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

export function createBoxScene(canvas: HTMLCanvasElement, options: Options): BoxScene {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const background = new THREE.Color(options.background);
  const scene = new THREE.Scene();
  scene.background = background;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = .62;

  const camera = new THREE.PerspectiveCamera(30, 1, 5, 20000);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, maxPolarAngle: 86 * DEG, minDistance: 160, maxDistance: 4000, autoRotateSpeed: .8});

  const key = new THREE.DirectionalLight(0xfff6ea, 2.1);
  key.position.set(-520, 1100, -620);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, {left: -760, right: 760, top: 760, bottom: -760, near: 200, far: 3200});
  key.shadow.normalBias = 2; // thin board would otherwise shadow itself (acne)
  key.target.position.set(0, 0, 150);
  const rim = new THREE.DirectionalLight(0xffeedd, .55);
  rim.position.set(700, 420, 900);
  scene.add(key, key.target, rim);

  // The floor has the page's colour and no lighting, so it never shows a horizon. The key light shades the box and
  // lets its walls shadow each other, but casts nothing on the floor: a directional light throws one long hard-edged
  // slab there, which no product photograph under softboxes has, and its thin sliver from board seen edge-on shimmered.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-RIGHT), new THREE.MeshBasicMaterial({color: background, toneMapped: false}));
  ground.position.y = -.05;
  // Drawn first and writing no depth: the shadow planes lie a hair above it, too close for the depth buffer to tell
  // apart at a distance, so testing against it tore the shadow into light streaks. Now only the box can hide them.
  ground.material.depthWrite = false; ground.renderOrder = -1;
  scene.add(ground);

  /*
   * Floor shadows as under a softbox: the box seen from below as depth, darker the closer it is to the floor, then
   * blurred (three.js webgl_shadow_contact). Two layers: a tight dark one where board meets the floor, and a wide soft
   * one that reaches higher, so a raised panel or the sheet turning over still darkens the floor gently beneath it.
   */
  const hBlur = new THREE.ShaderMaterial({...HorizontalBlurShader, depthTest: false});
  const vBlur = new THREE.ShaderMaterial({...VerticalBlurShader, depthTest: false});
  hBlur.uniforms = THREE.UniformsUtils.clone(HorizontalBlurShader.uniforms);
  vBlur.uniforms = THREE.UniformsUtils.clone(VerticalBlurShader.uniforms);
  // Each frame's shadow is eased into the last ones. A panel passing edge-on to the floor (the sheet standing upright
  // mid-turn) all but vanishes from below for a single frame; eased, that frame no longer pops, and a moving shadow
  // only trails its board by a few frames, as soft light hardly shows.
  const settle = new THREE.ShaderMaterial({
    uniforms: {tNew: {value: null}, tOld: {value: null}, k: {value: .3}},
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tNew, tOld; uniform float k; varying vec2 vUv; void main() { gl_FragColor = mix(texture2D(tOld, vUv), texture2D(tNew, vUv), k); }',
    depthTest: false, blending: THREE.NoBlending
  });
  const CS_SIZE = 1700;
  const csGeo = new THREE.PlaneGeometry(CS_SIZE, CS_SIZE).rotateX(RIGHT);
  const contact = new THREE.Group(); contact.position.set(0, .04, 180); scene.add(contact);
  const makeLayer = ({height, res, blurs, darkness, opacity}: {height: number; res: number; blurs: number[]; darkness: number; opacity: number}) => {
    const target = () => { const rt = new THREE.WebGLRenderTarget(res, res); rt.texture.generateMipmaps = false; return rt; };
    const rtA = target(), rtB = target(), history = [target(), target()];
    let current = 0, primed = false;
    const shown = new THREE.MeshBasicMaterial({map: history[0].texture, opacity, transparent: true, depthWrite: false});
    const plane = new THREE.Mesh(csGeo, shown);
    plane.renderOrder = 1; plane.scale.y = -1;
    const blurPlane = new THREE.Mesh(csGeo); blurPlane.visible = false;
    const cam = new THREE.OrthographicCamera(-CS_SIZE / 2, CS_SIZE / 2, CS_SIZE / 2, -CS_SIZE / 2, 0, height);
    // From just below the floor: the board's underside lies on it, and a camera level with it would clip it away.
    cam.rotation.x = RIGHT; cam.position.y = -1;
    contact.add(plane, blurPlane, cam);
    // Only the surface nearest the floor counts, with no blending: overlapping board layers would otherwise be mixed
    // in whatever order they happen to be drawn, and that order changes while the box folds.
    const depth = new THREE.MeshDepthMaterial({blending: THREE.NoBlending});
    depth.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace(
        'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
        `gl_FragColor = vec4( vec3( 0.0 ), pow( 1.0 - fragCoordZ, 1.6 ) * ${darkness.toFixed(2)} );`);
    };
    const blur = (amount: number) => {
      blurPlane.visible = true;
      blurPlane.material = hBlur; hBlur.uniforms.tDiffuse.value = rtA.texture; hBlur.uniforms.h.value = amount / CS_SIZE;
      renderer.setRenderTarget(rtB); renderer.render(blurPlane, cam);
      blurPlane.material = vBlur; vBlur.uniforms.tDiffuse.value = rtB.texture; vBlur.uniforms.v.value = amount / CS_SIZE;
      renderer.setRenderTarget(rtA); renderer.render(blurPlane, cam);
      blurPlane.visible = false;
    };
    return {
      plane,
      render() {
        scene.overrideMaterial = depth;
        renderer.setRenderTarget(rtA); renderer.clear(); renderer.render(scene, cam);
        scene.overrideMaterial = null;
        blurs.forEach(blur);
        const next = 1 - current;
        blurPlane.visible = true; blurPlane.material = settle;
        settle.uniforms.tNew.value = rtA.texture; settle.uniforms.tOld.value = history[current].texture;
        settle.uniforms.k.value = primed ? .3 : 1; primed = true;
        renderer.setRenderTarget(history[next]); renderer.render(blurPlane, cam);
        blurPlane.visible = false;
        shown.map = history[next].texture; current = next;
      },
      dispose() { [rtA, rtB, ...history].forEach(rt => rt.dispose()); depth.dispose(); shown.dispose(); }
    };
  };
  const layers = [
    // blurs: the step between the blur's taps, in mm on the floor (it reaches four steps each way)
    makeLayer({height: 60, res: 1024, blurs: [6, 3], darkness: 1.3, opacity: .55}),
    makeLayer({height: 420, res: 512, blurs: [34, 20, 10], darkness: 1, opacity: .4})
  ];
  const renderContact = () => {
    scene.background = null;
    ground.visible = false;
    layers.forEach(l => { l.plane.visible = false; });
    const alpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    layers.forEach(l => l.render());
    renderer.setRenderTarget(null); renderer.setClearAlpha(alpha);
    scene.background = background;
    ground.visible = true;
    layers.forEach(l => { l.plane.visible = true; });
  };

  /* Materials */
  const paper = noiseTexture(aniso);
  const outside = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .35, clearcoatRoughness: .2});
  const inside = new THREE.MeshStandardMaterial({roughness: .78, bumpMap: paper, bumpScale: .5});
  const edge = new THREE.MeshStandardMaterial({map: fluteTexture(options.insideUrl ? BOARD.print : BOARD.white, aniso), roughness: .95});
  const materials = [outside, inside, edge];
  let insideMode: Inside = options.insideUrl ? 'print' : 'white', insideTex: THREE.Texture | null = null, loaded = 0;
  const loader = new THREE.TextureLoader();
  const done = () => { if (++loaded === 2) options.onReady(); };
  loader.load(options.outsideUrl, tex => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    outside.map = tex; outside.needsUpdate = true; done();
  }, undefined, done);
  if (!options.insideUrl) { inside.color.set(BOARD.white); inside.roughness = .92; done(); }
  else loader.load(options.insideUrl, tex => {
    // The inside print is drawn as seen from inside the box: mirrored left to right against the outside.
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    insideTex = tex;
    if (insideMode === 'print') { inside.map = tex; inside.needsUpdate = true; }
    done();
  }, undefined, done);

  // The separator's print is drawn as seen from its print side, which faces up: mirrored like the box's inside print.
  const separatorPrint = new THREE.MeshStandardMaterial({roughness: .78, bumpMap: paper, bumpScale: .5});
  // Printed both sides: the back carries on the print's ground colour, plain.
  const separatorEdge = new THREE.MeshStandardMaterial({map: fluteTexture(BOARD.print, aniso, BOARD.print), roughness: .95});
  const separatorMaterials = [new THREE.MeshStandardMaterial({color: BOARD.print, roughness: .78, bumpMap: paper, bumpScale: .5}), separatorPrint, separatorEdge];
  if (options.separatorUrl) loader.load(options.separatorUrl, tex => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    separatorPrint.map = tex; separatorPrint.needsUpdate = true;
  });
  // The cups' print faces out, as the box's outside does, and is drawn as seen from there; their back is its cream.
  const portionPrint = new THREE.MeshStandardMaterial({roughness: .8, bumpMap: paper, bumpScale: .3});
  const portionBack = new THREE.MeshStandardMaterial({color: BOARD.cream, roughness: .85, bumpMap: paper, bumpScale: .3});
  const portionMaterials = [portionPrint, portionBack, portionBack];
  if (options.separatorUrl && options.portionUrl) loader.load(options.portionUrl, tex => {
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    portionPrint.map = tex; portionPrint.needsUpdate = true;
  });

  /* Panels → nested pivots, one per crease */
  type Joint<Key extends string> = {pivot: THREE.Group; origin: THREE.Vector3; axis: THREE.Vector3; out: THREE.Vector3; key: Key; slide: number};
  const up = new THREE.Vector3(0, 1, 0);
  function build<Key extends string>(panel: Panel<Key>, parent: THREE.Object3D, frame: Frame, mats: THREE.Material[], joints: Joint<Key>[]) {
    const hinges = [panel.hinge, ...(panel.children ?? []).map(c => c.hinge)].filter((h): h is Hinge => !!h);
    const mesh = new THREE.Mesh(panelGeometry(panel.poly, hinges, frame, panel.holes), mats);
    mesh.castShadow = mesh.receiveShadow = true;
    let holder: THREE.Object3D = parent;
    if (panel.hinge && panel.key !== 'base') {
      const h = panel.hinge, mid = (h.from + h.to) / 2, [cu, cv] = centroid(panel.poly);
      // Pivot on the fold's outside face, so the board wraps the corner without a gap.
      const y = panel.pivot === undefined ? frame.pivot : panel.pivot * frame.thickness;
      const origin = h.axis === 'u' ? new THREE.Vector3(frame.x(h.at), y, frame.z(mid)) : new THREE.Vector3(frame.x(mid), y, frame.z(h.at));
      const out = h.axis === 'u' ? new THREE.Vector3(Math.sign(cu - h.at), 0, 0) : new THREE.Vector3(0, 0, Math.sign(cv - h.at));
      const pivot = new THREE.Group(); pivot.position.copy(origin); parent.add(pivot);
      const inner = new THREE.Group(); inner.position.copy(origin).negate(); pivot.add(inner);
      joints.push({pivot, origin, axis: new THREE.Vector3().crossVectors(out, up), out, key: panel.key as Key, slide: panel.slide ?? 0});
      holder = inner;
    }
    holder.add(mesh);
    panel.children?.forEach(child => build(child, holder, frame, mats, joints));
  }
  const turn = <Key extends string>(j: Joint<Key>, angle: number) => {
    j.pivot.quaternion.setFromAxisAngle(j.axis, angle);
    j.pivot.position.copy(j.origin);
    if (j.slide) j.pivot.position.addScaledVector(j.out, j.slide * clamp01(angle / RIGHT));
  };
  let fold = 1;
  const root = new THREE.Group(); scene.add(root);
  const joints: Joint<FoldKey>[] = [];
  build(KALEIDO_DIELINE, root, BOX_FRAME, materials, joints);
  const halfWidth = SHEET.width / 2 * PT_MM;

  /*
   * The separator: a platform, print side up, standing on its flaps folded down into legs. Its back is the print's
   * ground colour, plain; the desserts sit in its eight openings, on the box's floor.
   */
  const separator = new THREE.Group(); separator.visible = false; scene.add(separator);
  const separatorJoints: Joint<'flap'>[] = [];
  let separatorOn = !!options.separatorUrl;
  if (options.separatorUrl) build(SEPARATOR_DIELINE, separator, SEPARATOR_FRAME, separatorMaterials, separatorJoints);

  /*
   * The portion cups, one in each of the separator's openings, on the box's floor. They are placed in the separator's
   * frame, so they sit lower than it by its legs. Each turns to lie along its opening, and comes in folded.
   */
  const portionJoints: Joint<PortionKey>[] = [], cups: THREE.Group[] = [];
  const cupFloor = -(SEPARATOR_MM.height - SEPARATOR_BOARD_MM + .1);
  if (options.separatorUrl && options.portionUrl) for (const opening of SEPARATOR_OPENINGS) {
    const [cu, cv] = centroid([...opening]);
    const [[au, av], [bu, bv]] = opening;
    const cup = new THREE.Group();
    cup.position.set(SEPARATOR_FRAME.x(cu), cupFloor, SEPARATOR_FRAME.z(cv));
    // The opening's first side is a long one: turn the cup's length (x) along it.
    cup.rotation.y = Math.atan2(-(bv - av), bu - au);
    separator.add(cup); cups.push(cup);
    build(PORTION_DIELINE, cup, PORTION_FRAME, portionMaterials, portionJoints);
  }
  for (const j of portionJoints) turn(j, PORTION_FOLDED[j.key]);

  /** Sets every part to fold progress `t`; `applyFold` also reports it. */
  function pose(t: number) {
    const angles = foldAngles(t);
    for (const j of joints) turn(j, angles[j.key]);
    const placed = separatorAt(t);
    separator.visible = separatorOn && placed.shown;
    for (const j of separatorJoints) turn(j, placed.flap);
    cups.forEach((cup, i) => {
      const {shown, drop} = portionAt(t, i);
      cup.visible = shown;
      // Lowered in from well above the view, slowing as it settles.
      cup.position.y = cupFloor + 900 * drop ** 3;
    });
    // Standing on its legs on the box's floor (its inside face), a hair above it; falling in from well above the view.
    // A leg reaches from the crease, on the top face, a flap's length down.
    separator.position.y = T + SEPARATOR_MM.height - SEPARATOR_BOARD_MM + .2 + placed.drop * 1100;
    const f = flipAt(t);
    root.rotation.z = Math.PI * (1 - f);
    root.position.y = T * (1 - f) + Math.sin(Math.PI * f) * (halfWidth + 12);
  }
  function applyFold(t: number) {
    fold = t;
    pose(t);
    options.onFold(t);
  }

  /* Animation: either towards a preset (eased, camera glides to its pose) or the full fold (camera follows PATH). */
  type Tween = {from: number; to: number; start: number; duration: number; follow: boolean; camera: boolean; camFrom: {pos: V3; target: V3}; camTo?: {pos: V3; target: V3}};
  let tween: Tween | null = null;
  const camNow = () => ({pos: camera.position.toArray() as V3, target: controls.target.toArray() as V3});
  const setCam = (pos: V3, target: V3) => { camera.position.set(...pos); controls.target.set(...target); };

  /*
   * Framing: a pose gives the direction to look from; the camera is set back along it just far enough for the whole
   * box, as folded right now (lid included, separator and cups not), to fill the view, aimed at its middle. So the
   * box stays centred and whole however far it is opened and whatever the viewer's shape.
   */
  const bounds = new THREE.Box3(), corner = new THREE.Vector3(), centre = new THREE.Vector3();
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), upward = new THREE.Vector3();
  function framed(p: {pos: V3; target: V3}) {
    root.updateMatrixWorld(true);
    bounds.setFromObject(root); bounds.getCenter(centre);
    dir.set(...p.pos).sub(new THREE.Vector3(...p.target)).normalize();
    side.crossVectors(up, dir).normalize();
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    upward.crossVectors(dir, side);
    const tanV = Math.tan(camera.fov * DEG / 2) * .98, tanH = tanV * camera.aspect;
    let distance = 0;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).sub(centre);
      const near = corner.dot(dir);
      distance = Math.max(distance, near + Math.abs(corner.dot(side)) / tanH, near + Math.abs(corner.dot(upward)) / tanV);
    }
    return {pos: centre.clone().addScaledVector(dir, distance).toArray() as V3, target: centre.toArray() as V3};
  }
  /** The framed pose for fold progress `t`, measured with the box posed there for a moment. */
  function framedAt(p: {pos: V3; target: V3}, t: number) {
    pose(t);
    const out = framed(p);
    pose(fold);
    return out;
  }
  // Grabbing the view stops the camera move, not the fold.
  const grab = () => { if (tween) tween.camera = false; };
  controls.addEventListener('start', grab);

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const render = () => { renderContact(); renderer.render(scene, camera); };
  applyFold(1);
  { const p = framed(POSES.closed); setCam(p.pos, p.target); }
  renderer.setAnimationLoop(now => {
    if (tween) {
      const k = clamp01((now - tween.start) / Math.max(1, tween.duration));
      const t = tween.from + (tween.to - tween.from) * (tween.follow ? k : ease(k));
      applyFold(t);
      if (tween.camera && tween.follow) {
        const goal = framed(pathPose(t)), kk = ease(clamp01((now - tween.start) / 900));
        setCam(lerp3(tween.camFrom.pos, goal.pos, kk), lerp3(tween.camFrom.target, goal.target, kk));
      } else if (tween.camera && tween.camTo) {
        setCam(lerp3(tween.camFrom.pos, tween.camTo.pos, ease(k)), lerp3(tween.camFrom.target, tween.camTo.target, ease(k)));
      }
      if (k >= 1) tween = null;
    }
    controls.update();
    render();
  });

  return {
    setFold(t) {
      tween = null; applyFold(t);
      // Scrubbing keeps the box framed as well, from wherever the view looks now.
      const p = framed(camNow()); setCam(p.pos, p.target);
    },
    preset(name) {
      const p = POSES[name];
      tween = {from: fold, to: p.t, start: performance.now(), duration: 600 + Math.abs(p.t - fold) * 3200, follow: false, camera: true, camFrom: camNow(), camTo: framedAt(p, p.t)};
    },
    play() {
      const from = fold > .995 ? 0 : fold;
      tween = {from, to: 1, start: performance.now(), duration: (1 - from) * 13000, follow: true, camera: true, camFrom: camNow()};
    },
    setInside(mode) {
      insideMode = mode;
      inside.map = mode === 'print' ? insideTex : null;
      inside.color.set(mode === 'print' ? 0xffffff : BOARD[mode]);
      inside.roughness = mode === 'print' ? .78 : .92;
      inside.needsUpdate = true;
      edge.map?.dispose(); edge.map = fluteTexture(BOARD[mode], aniso); edge.needsUpdate = true;
    },
    setFinish(mode) {
      const gloss = mode === 'gloss';
      Object.assign(outside, {roughness: gloss ? .34 : .62, clearcoat: gloss ? .7 : 0, clearcoatRoughness: gloss ? .12 : .2});
    },
    setSpin(on) { controls.autoRotate = on; },
    setSeparator(on) { separatorOn = on && !!options.separatorUrl; applyFold(fold); },
    snapshot() {
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(Math.max(2, ratio * 1.5)); resize(); render();
      return new Promise(resolve => canvas.toBlob(blob => { renderer.setPixelRatio(ratio); resize(); resolve(blob); }, 'image/png'));
    },
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.removeEventListener('start', grab);
      controls.dispose();
      scene.traverse(object => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      [outside, inside, edge, hBlur, vBlur, settle, ground.material, ...separatorMaterials, portionPrint, portionBack].forEach(m => m.dispose());
      [outside.map, insideTex, edge.map, paper, envMap, separatorPrint.map, separatorEdge.map, portionPrint.map].forEach(t => t?.dispose());
      layers.forEach(l => l.dispose());
      pmrem.dispose(); renderer.dispose();
    }
  };
}
