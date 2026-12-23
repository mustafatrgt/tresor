import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {HorizontalBlurShader} from 'three/addons/shaders/HorizontalBlurShader.js';
import {VerticalBlurShader} from 'three/addons/shaders/VerticalBlurShader.js';
import {ease} from '@/lib/packaging/kaleido-dieline';
import {DEG, RIGHT, clamp01, lerp3, noiseTexture, type Finish, type Inside, type Kit, type Model, type Pose, type Preset, type V3} from './parts';
import {kaleidoModel, type KaleidoPrints} from './kaleido-model';
import type {KaleidoInsert} from '@/lib/packaging/kaleido-inserts';
import {palaisModel,type PalaisPrints} from './palais-model';
import {BAG_LOGOS, bagModel} from './bag-model';
import {PALAIS_BAG, SHARED_BAG, bagOf} from '@/lib/packaging/bag-dieline';

/**
 * The stage for a box mockup: a three.js scene lit by a studio environment with soft and contact shadows, a camera
 * that keeps the box framed, and the animation that folds it. The box itself is a model (`kaleido-model`,
 * `palais-model`, `bag-model`): board or paper panels with real thickness, printed outside and inside, folded along their dieline's creases.
 * Units are millimetres; the box stands on the floor at the origin, its front facing −z.
 */

export type {Finish, Inside, Preset};
export type BoxModel = 'kaleido' | 'palais' | 'palaisBag' | 'sharedBag';
export type BoxScene = {
  setFold(t: number): void;
  focusDesserts(view:'tray'|'detail'|'over'): void;
  focusNote(): void;
  palaisView(view:'front'|'rear'|'general'|'open'|'top'|number):void;
  preset(name: Preset): void;
  play(): void;
  setInside(mode: Inside): void;
  setFinish(mode: Finish): void;
  setSpin(on: boolean): void;
  setSeparator(on: boolean): void;
  /** Opens or closes a cover over a hidden message, turning to it when it opens. */
  setReveal(on: boolean): void;
  snapshot(): Promise<Blob | null>;
  dispose(): void;
};
type Options = {
  palaisPreview?: PalaisPrints['palaisPreview'];
  preview?: KaleidoPrints['preview'];
  model: BoxModel;
  outsideUrl: string;
  /** Print of the inside, if the box is printed inside; without it the inside starts as white board. */
  insideUrl?: string;
  /** Print of the separator laid inside the box, if the box has one. */
  separatorUrl?: string;
  /** The portion cups set in the separator's openings; shown only with the separator. */
  portionUrl?: string;
  /** Kaleido-die boxes: which separator openings and cups stand inside. */
  insert?: KaleidoInsert;
  /** The cover glued over a message facade, and the cake boxes set in the tops (Votre Palais). */
  coverUrl?: string;
  cakeBoxUrl?: string;
  /** The Votre Palais box carried in its bag: the box's own prints (outside, cover, cake boxes). */
  castleUrl?: string;
  castleCoverUrl?: string;
  castleCakeBoxUrl?: string;
  /** The Kaleido-die boxes carried in the shared bag: each box's own prints. */
  boxes?: KaleidoPrints[];
  background: string;
  /** Called with the fold progress whenever it changes (slider, preset or play). */
  onFold(t: number): void;
  onReady(): void;
};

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
  const kaleidoShop = options.preview && options.insert === 'kaleido';
  scene.environmentIntensity = kaleidoShop ? .42 : .62;

  const camera = new THREE.PerspectiveCamera(30, 1, 5, 20000);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, maxPolarAngle: 86 * DEG, minDistance: 160, maxDistance: 4000, autoRotateSpeed: .8});

  const key = new THREE.DirectionalLight(0xfff6ea, 2.1);
  key.position.set(-520, 1100, -620);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, {left: -760, right: 760, top: 760, bottom: -760, near: 200, far: 3200});
  if (kaleidoShop) Object.assign(key.shadow.camera, {left:-390,right:390,top:390,bottom:-390});
  key.shadow.normalBias = kaleidoShop ? .22 : options.palaisPreview ? .24 : 2; // thin board would otherwise shadow itself (acne)
  key.target.position.set(0, 0, 150);
  const rim = new THREE.DirectionalLight(0xffeedd, .55);
  rim.position.set(700, 420, 900);
  scene.add(key, key.target, rim);

  const paper = noiseTexture(aniso);
  const kit: Kit = {scene, aniso, paper, loader: new THREE.TextureLoader()};
  const model: Model = options.model === 'palais' ? palaisModel(kit, options)
    : options.model === 'palaisBag' ? bagModel(kit, bagOf(PALAIS_BAG), {
      outsideUrl: options.outsideUrl, logo: BAG_LOGOS.palais,
      castle: options.castleUrl ? {outsideUrl: options.castleUrl, coverUrl: options.castleCoverUrl, cakeBoxUrl: options.castleCakeBoxUrl} : undefined
    })
    : options.model === 'sharedBag' ? bagModel(kit, bagOf(SHARED_BAG), {outsideUrl: options.outsideUrl, logo: BAG_LOGOS.shared, boxes: options.boxes})
    : kaleidoModel(kit, options);
  const root = model.root;
  model.ready.then(() => options.onReady());
  let fold = 1, reveal = 0;
  function applyFold(t: number) {
    fold = t;
    model.pose(t);
    options.onFold(t);
  }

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
  const contact = new THREE.Group(); contact.position.set(...model.shadowCentre); scene.add(contact);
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


  /* Animation: either towards a preset (eased, camera glides to its pose) or the full fold (camera follows PATH). */
  type Tween = {from: number; to: number; start: number; duration: number; follow: boolean; camera: boolean; camFrom: Pose; camTo?: Pose};
  let tween: Tween | null = null;
  // Opening a message cover runs on its own clock, beside the fold.
  let revealTween: {from: number; to: number; start: number; duration: number} | null = null;
  const revealTo = (to: number, duration: number) => {
    if (!model.setReveal) return;
    revealTween = Math.abs(to - reveal) < 1e-3 ? null : {from: reveal, to, start: performance.now(), duration: duration * Math.abs(to - reveal)};
  };
  const camNow = (): Pose => ({pos: camera.position.toArray() as V3, target: controls.target.toArray() as V3});
  const setCam = (pos: V3, target: V3) => { camera.position.set(...pos); controls.target.set(...target); };

  /*
   * Framing: a pose gives the direction to look from; the camera is set back along it just far enough for the whole
   * box, as folded right now (lid included, separator and cups not), to fill the view, aimed at its middle. So the
   * box stays centred and whole however far it is opened and whatever the viewer's shape.
   */
  const bounds = new THREE.Box3(), corner = new THREE.Vector3(), centre = new THREE.Vector3();
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), upward = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  function framed(p: Pose) {
    root.updateMatrixWorld(true);
    bounds.setFromObject(root);
    if(options.palaisPreview) bounds.max.y=Math.max(285,bounds.max.y);
    bounds.getCenter(centre);
    dir.set(...p.pos).sub(new THREE.Vector3(...p.target)).normalize();
    side.crossVectors(up, dir).normalize();
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    upward.crossVectors(dir, side);
    const tanV = Math.tan(camera.fov * DEG / 2) * (options.palaisPreview ? .93 : .98), tanH = tanV * camera.aspect;
    let distance = 0;
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).sub(centre);
      const near = corner.dot(dir);
      distance = Math.max(distance, near + Math.abs(corner.dot(side)) / tanH, near + Math.abs(corner.dot(upward)) / tanV);
    }
    return {pos: centre.clone().addScaledVector(dir, distance).toArray() as V3, target: centre.toArray() as V3};
  }
  /** The framed pose for fold progress `t`, measured with the box posed there for a moment. */
  function framedAt(p: Pose, t: number) {
    model.pose(t);
    const out = framed(p);
    model.pose(fold);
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
  { const p = framed(model.poses.closed); setCam(p.pos, p.target); }
  renderer.setAnimationLoop(now => {
    if (tween) {
      const k = clamp01((now - tween.start) / Math.max(1, tween.duration));
      const t = tween.from + (tween.to - tween.from) * (tween.follow ? k : ease(k));
      applyFold(t);
      if (tween.camera && tween.follow) {
        const goal = framed(model.pathPose(t)), kk = ease(clamp01((now - tween.start) / 900));
        setCam(lerp3(tween.camFrom.pos, goal.pos, kk), lerp3(tween.camFrom.target, goal.target, kk));
      } else if (tween.camera && tween.camTo) {
        setCam(lerp3(tween.camFrom.pos, tween.camTo.pos, ease(k)), lerp3(tween.camFrom.target, tween.camTo.target, ease(k)));
      }
      if (k >= 1) tween = null;
    }
    if (revealTween) {
      const k = clamp01((now - revealTween.start) / Math.max(1, revealTween.duration));
      reveal = revealTween.from + (revealTween.to - revealTween.from) * ease(k);
      model.setReveal?.(reveal);
      if (k >= 1) revealTween = null;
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
    focusDesserts(view) {
      const tray = view === 'tray';
      const d = tray ? Math.max(360,460/camera.aspect) : Math.max(660,740/camera.aspect);
      const pos:V3 = tray ? [-53+.27*d,39+.54*d,-29-.80*d] : view==='over' ? [0,60+d,-.08*d] : [-.17*d,41+.69*d,-.69*d];
      tween={from:fold,to:.84,start:performance.now(),duration:750,follow:false,camera:true,
        camFrom:camNow(),camTo:{pos,target:tray?[-53,39,-29]:[0,41,0]}};
    },
    palaisView(view) {
      if(typeof view==='number'){
        const x=(view-2)*81.5,y=[82,164,246,164,82][view],d=Math.max(257,280/camera.aspect);
        tween={from:fold,to:1,start:performance.now(),duration:760,follow:false,camera:true,camFrom:camNow(),
          camTo:{pos:[x+(view<2?-.23:.23)*d,y+.56*d,-.80*d],target:[x,y,0]}};
        return;
      }
      revealTo(view==='open'?1:0,1800);
      const pos:V3=view==='general'?[370,427,-901]:view==='top'?[0,1000,-300]:[0,246,view==='front'?-950:950];
      tween={from:fold,to:1,start:performance.now(),duration:600,follow:false,camera:true,camFrom:camNow(),
        camTo:framed({pos,target:[0,135,0]})};
    },
    focusNote() {
      if(options.palaisPreview){
        const d=Math.max(260,470/camera.aspect);
        revealTo(1,1450);
        tween={from:fold,to:1,start:performance.now(),duration:650,follow:false,camera:true,camFrom:camNow(),
          camTo:{pos:[0,41,46+d],target:[0,41,44]}};
        return;
      }
      const d = Math.max(390, 425 / camera.aspect);
      tween = {from: fold, to: .84, start: performance.now(), duration: 720, follow: false, camera: true,
        camFrom: camNow(), camTo: {pos: [0, 146 + .31*d, 204 - .95*d], target: [0,146,204]}};
    },
    preset(name) {
      const p = model.poses[name];
      if (p.reveal !== undefined) revealTo(p.reveal, 1800);
      tween = {from: fold, to: p.t, start: performance.now(), duration: 600 + Math.abs(p.t - fold) * 3200, follow: false, camera: true, camFrom: camNow(), camTo: framedAt(p, p.t)};
    },
    play() {
      const from = fold > .995 ? 0 : fold;
      revealTo(0, 900);
      tween = {from, to: 1, start: performance.now(), duration: (1 - from) * 13000, follow: true, camera: true, camFrom: camNow()};
    },
    setInside(mode) { model.setInside?.(mode); },
    setFinish(mode) { model.setFinish(mode); },
    setSpin(on) { controls.autoRotate = on; },
    setSeparator(on) { model.setSeparator?.(on); },
    setReveal(on) {
      revealTo(on ? 1 : 0, 1800);
      // Opening it turns the view to it, the box built if it was not.
      if (on) tween = {from: fold, to: 1, start: performance.now(), duration: 600 + (1 - fold) * 3200, follow: false, camera: true, camFrom: camNow(), camTo: framedAt(model.poses.open, 1)};
    },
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
      [hBlur, vBlur, settle, ground.material].forEach(m => m.dispose());
      model.dispose();
      [paper, envMap].forEach(t => t.dispose());
      layers.forEach(l => l.dispose());
      pmrem.dispose(); renderer.dispose();
    }
  };
}
