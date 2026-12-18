import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {addSweets} from './box-story-sweets';

/**
 * "Kutunun hikâyesi" bölümünün 3D sahnesi. Her model (public/models/kutular) kapalı kutudur ve içinde "open"
 * adlı bir canlandırma taşır: 0 kapalı, 1 açık. Votre Palais'te önce kuşak ("banner" düğümü) kayıp solar, sonra
 * kapak kanatları açılır. Sahne yalnızca bir şey değiştiğinde çizilir; bölüm ekranda değilken hiç çizim yapılmaz.
 */
export type BoxStoryScene = {
  /**
   * Gösterilecek kutu: model ve kaplarındaki tatlıların üstüne gelecek lezzet fotoğrafları. İlk istendiğinde yüklenir,
   * sonra bellekte kalır. Yüklendiğinde çözülür.
   */
  show(url: string, tops: readonly string[]): Promise<void>;
  /** Kapağın açıklığı, 0..1. */
  setOpen(open: number): void;
  /** Kutunun dikey eksen etrafındaki dönüşü (radyan). */
  setYaw(yaw: number): void;
  setActive(active: boolean): void;
  dispose(): void;
};

const DEG = Math.PI / 180;
/** Kamera, kutuya hafif yukarıdan ve önden bakar. */
const ELEVATION = 24 * DEG;

type Loaded = {root: THREE.Object3D; mixer: THREE.AnimationMixer; action: THREE.AnimationAction; fade: THREE.Material[]; radius: number; centre: THREE.Vector3};

export function createBoxStoryScene(canvas: HTMLCanvasElement): BoxStoryScene {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = envMap;
  scene.environmentIntensity = .7;
  const key = new THREE.DirectionalLight(0xfff3e4, 1.9);
  key.position.set(-1.2, 2.4, 1.6);
  const rim = new THREE.DirectionalLight(0xffe6cc, .6);
  rim.position.set(1.6, 1, -1.4);
  scene.add(key, rim);

  // Kutunun altındaki yumuşak gölge: ışık hesabı yerine tek bir yarı saydam leke, ucuz ve her cihazda aynı.
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const g = shadowCanvas.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(20,6,12,.55)'); grad.addColorStop(.55, 'rgba(20,6,12,.22)'); grad.addColorStop(1, 'rgba(20,6,12,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: shadowTexture, transparent: true, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  const turntable = new THREE.Group();
  scene.add(turntable);
  const camera = new THREE.PerspectiveCamera(28, 1, .01, 50);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cache = new Map<string, Promise<Loaded>>();
  let current: Loaded | null = null, open = 0, yaw = 0, active = false, dirty = true, frame = 0, disposed = false;

  function load(url: string, tops: readonly string[]) {
    let entry = cache.get(url);
    if (!entry) {
      entry = loader.loadAsync(url).then(async gltf => {
        const root = gltf.scene;
        // Kaplar boş gelir; tatlılar burada kurulur.
        await addSweets(root, tops);
        const clip = gltf.animations.find(a => a.name === 'open') ?? gltf.animations[0] ?? new THREE.AnimationClip('open', 1, []);
        const mixer = new THREE.AnimationMixer(root);
        const action = mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce, 1); action.clampWhenFinished = true; action.play(); action.paused = true;
        // Votre Palais'in kuşağı, kapak açılırken solarak kaybolur.
        const fade: THREE.Material[] = [];
        root.getObjectByName('banner')?.traverse(o => {
          if (!(o instanceof THREE.Mesh)) return;
          o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
          for (const m of [o.material].flat()) { m.transparent = true; fade.push(m); }
        });
        // Çerçeve, açık hâle göre ölçülür: kapak kalkınca kutu yükselir, yine de kadrajda kalmalı.
        pose({mixer, action, fade}, clip.duration);
        const box = new THREE.Box3().setFromObject(root);
        const centre = box.getCenter(new THREE.Vector3());
        root.position.set(-centre.x, -box.min.y, -centre.z);
        pose({mixer, action, fade}, 0);
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        return {root, mixer, action, fade, radius: sphere.radius, centre: new THREE.Vector3(0, (box.max.y - box.min.y) * .42, 0)};
      });
      cache.set(url, entry);
    }
    return entry;
  }

  function pose(model: Pick<Loaded, 'mixer' | 'action' | 'fade'>, time: number) {
    model.action.time = time;
    model.mixer.update(0);
    const gone = Math.min(1, time / .35);
    for (const m of model.fade) m.opacity = 1 - gone;
  }

  function frameCamera() {
    if (!current) return;
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Kutunun çevresindeki küre hem yatayda hem dikeyde sığacak kadar geri çekilir.
    const vFov = camera.fov * DEG, hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const distance = current.radius * .94 / Math.sin(Math.min(vFov, hFov) / 2);
    camera.position.set(0, Math.sin(ELEVATION) * distance + current.centre.y, Math.cos(ELEVATION) * distance);
    camera.lookAt(current.centre);
    camera.near = distance / 20; camera.far = distance * 4;
    camera.updateProjectionMatrix();
    shadow.scale.setScalar(current.radius * 2.3);
    dirty = true;
  }

  function render() {
    frame = 0;
    if (disposed || !active) return;
    if (dirty && current) {
      pose(current, open * current.action.getClip().duration);
      turntable.rotation.y = yaw;
      renderer.render(scene, camera);
      dirty = false;
    }
  }
  const request = () => { dirty = true; if (!frame && active) frame = requestAnimationFrame(render); };

  const resize = new ResizeObserver(() => { frameCamera(); request(); });
  resize.observe(canvas);

  return {
    async show(url, tops) {
      const model = await load(url, tops);
      if (disposed) return;
      if (current) turntable.remove(current.root);
      current = model;
      turntable.add(model.root);
      frameCamera();
      // Dokular ilk çizimden önce GPU'ya yüklenir; geçişte takılma olmaz.
      await renderer.compileAsync(scene, camera).catch(() => {});
      request();
    },
    setOpen(value) { if (value !== open) { open = value; request(); } },
    setYaw(value) { if (value !== yaw) { yaw = value; request(); } },
    setActive(value) { active = value; if (value) request(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      const release = (o: THREE.Object3D) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose();
          m.dispose();
        }
      };
      scene.traverse(release);
      cache.forEach(entry => entry.then(model => model.root.traverse(release)).catch(() => {}));
      [envMap, shadowTexture].forEach(t => t.dispose());
      pmrem.dispose(); renderer.dispose();
    }
  };
}
