import * as THREE from 'three';
import {BOARD_MM as T, KALEIDO_DIELINE, ORIGIN, PT_MM, SHEET, OPEN_T, flipAt, foldAngles, type FoldKey, type Point} from '@/lib/packaging/kaleido-dieline';
import {SEPARATOR_BOARD_MM, SEPARATOR_MM, SEPARATOR_ORIGIN, SEPARATOR_SHEET, separatorAt, separatorDieline} from '@/lib/packaging/kaleido-separator';
import {PORTION_BOARD_MM, portionAt, type PortionDie, type PortionKey} from '@/lib/packaging/kaleido-portion';
import {KALEIDO_INSERTS, type KaleidoInsert} from '@/lib/packaging/kaleido-inserts';
import {BOARD, build, centroid, fluteTexture, loadTexture, pathPose, turn, type Frame, type Inside, type Joint, type Kit, type Model, type V3} from './parts';

/**
 * The Kaleido box (and the boxes cut on its die): a pizza-style mailer folded from its dieline, printed outside and
 * inside, with the separator and portion cups that stand in it (`insert`: which openings and cups the box has). The base's centre sits on the floor at the origin
 * and the box's front faces −z.
 */

const X = (u: number) => (u - ORIGIN.u) * PT_MM;
const Z = (v: number) => (v - ORIGIN.v) * PT_MM;
const BOX_FRAME: Frame = {x: X, z: Z, uv: (u, v) => [u / SHEET.width, v / SHEET.height], thickness: T, pivot: 0};
const SEPARATOR_FRAME: Frame = {
  x: u => (u - SEPARATOR_ORIGIN.u) * PT_MM,
  z: v => (v - SEPARATOR_ORIGIN.v) * PT_MM,
  uv: (u, v) => [(u - SEPARATOR_SHEET.u) / SEPARATOR_SHEET.width, (v - SEPARATOR_SHEET.v) / SEPARATOR_SHEET.height],
  thickness: SEPARATOR_BOARD_MM,
  // Its flaps fold down, away from the print: the print is on the outside of the fold.
  pivot: SEPARATOR_BOARD_MM
};
const portionFrame = ({origin, sheet}: PortionDie): Frame => ({
  x: u => (u - origin.u) * PT_MM,
  z: v => (v - origin.v) * PT_MM,
  uv: (u, v) => [(u - sheet.u) / sheet.width, (v - sheet.v) / sheet.height],
  thickness: PORTION_BOARD_MM,
  // Its walls fold up away from the print, as the box's do: the print is on the outside.
  pivot: 0
});

/** The camera's path while the box folds itself (fold progress → pose). */
const PATH: [number, V3, V3][] = [
  [0, [0, 2300, -760], [0, 0, 40]],
  [.13, [300, 1900, -950], [0, 0, 170]],
  [.45, [700, 900, -1000], [0, 90, 120]],
  [.75, [720, 720, -1150], [0, 140, 50]],
  [.86, [700, 700, -1150], [0, 140, 40]],
  [1, [470, 360, -640], [0, 22, 0]]
];

export type KaleidoPrints = {outsideUrl: string; insideUrl?: string; separatorUrl?: string; portionUrl?: string; insert?: KaleidoInsert; preview?: {cup(group: THREE.Group, index: number): void; lid(texture: THREE.Texture): void}};

export function kaleidoModel(kit: Kit, prints: KaleidoPrints): Model {
  const {openings, portion, aim} = KALEIDO_INSERTS[prints.insert ?? 'kaleido'];
  const {scene, aniso, paper} = kit;
  const outside = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .35, clearcoatRoughness: .2});
  const inside = new THREE.MeshStandardMaterial({roughness: .78, bumpMap: paper, bumpScale: .5});
  const edge = new THREE.MeshStandardMaterial({map: fluteTexture(prints.insideUrl ? BOARD.print : BOARD.white, aniso), roughness: .95});
  const materials = [outside, inside, edge];
  let insideMode: Inside = prints.insideUrl ? 'print' : 'white', insideTex: THREE.Texture | null = null;
  const outsideReady = loadTexture(kit, prints.outsideUrl).then(tex => { outside.map = tex; outside.needsUpdate = true; });
  if (!prints.insideUrl) { inside.color.set(BOARD.white); inside.roughness = .92; }
  const insideReady = prints.insideUrl ? loadTexture(kit, prints.insideUrl, tex => {
    // The inside print is drawn as seen from inside the box: mirrored left to right against the outside.
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
  }).then(tex => {
    if (tex) prints.preview?.lid(tex);
    insideTex = tex;
    if (insideMode === 'print') { inside.map = tex; inside.needsUpdate = true; }
  }) : Promise.resolve();

  // The separator's print is drawn as seen from its print side, which faces up: mirrored like the box's inside print.
  const separatorPrint = new THREE.MeshStandardMaterial({roughness: .78, bumpMap: paper, bumpScale: .5});
  // Printed both sides: the back carries on the print's ground colour, plain.
  const separatorEdge = new THREE.MeshStandardMaterial({map: fluteTexture(BOARD.print, aniso, BOARD.print), roughness: .95});
  const separatorMaterials = [new THREE.MeshStandardMaterial({color: BOARD.print, roughness: .78, bumpMap: paper, bumpScale: .5}), separatorPrint, separatorEdge];
  if (prints.separatorUrl) loadTexture(kit, prints.separatorUrl, tex => {
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
  }).then(tex => { separatorPrint.map = tex; separatorPrint.needsUpdate = true; });
  // The cups' print faces out, as the box's outside does, and is drawn as seen from there; their back is its cream.
  const portionPrint = new THREE.MeshStandardMaterial({roughness: .8, bumpMap: paper, bumpScale: .3});
  const portionBack = new THREE.MeshStandardMaterial({color: BOARD.cream, roughness: .85, bumpMap: paper, bumpScale: .3});
  const portionMaterials = [portionPrint, portionBack, portionBack];
  if (prints.separatorUrl && prints.portionUrl) loadTexture(kit, prints.portionUrl).then(tex => { portionPrint.map = tex; portionPrint.needsUpdate = true; });

  const root = new THREE.Group(); scene.add(root);
  const joints: Joint<FoldKey>[] = [];
  build(KALEIDO_DIELINE, root, BOX_FRAME, materials, joints);
  const halfWidth = SHEET.width / 2 * PT_MM;

  /*
   * The separator: a platform, print side up, standing on its flaps folded down into legs. Its back is the print's
   * ground colour, plain; the desserts sit in its openings, on the box's floor.
   */
  const separator = new THREE.Group(); separator.visible = false; scene.add(separator);
  const customTrays = prints.preview && prints.insert === 'kaleido';
  const platform = new THREE.Group();
  separator.add(platform);
  if (customTrays) platform.scale.y = .55;
  const separatorJoints: Joint<'flap'>[] = [];
  let separatorOn = !!prints.separatorUrl;
  if (prints.separatorUrl) build(separatorDieline(openings), platform, SEPARATOR_FRAME, separatorMaterials, separatorJoints);

  /*
   * The portion cups, one in each of the separator's openings, on the box's floor. They are placed in the separator's
   * frame, so they sit lower than it by its legs. Each turns to lie along its opening, and comes in folded.
   */
  const portionJoints: Joint<PortionKey>[] = [], cups: THREE.Group[] = [];
  const cupFloor = customTrays ? -16 : -(SEPARATOR_MM.height - SEPARATOR_BOARD_MM + .1);
  if (prints.separatorUrl && (prints.portionUrl || customTrays)) for (const opening of openings) {
    const [cu, cv] = centroid([...opening]);
    // A slice lies from the opening's tip to the middle of its wide end; any other cup along the first side.
    const [[au, av], [bu, bv]]: Point[] = aim === 'tip'
      ? [opening[0], [(opening[1][0] + opening[2][0]) / 2, (opening[1][1] + opening[2][1]) / 2]]
      : opening;
    const cup = new THREE.Group();
    cup.position.set(SEPARATOR_FRAME.x(cu), cupFloor, SEPARATOR_FRAME.z(cv));
    // Turn the cup's length (x) along that line.
    cup.rotation.y = Math.atan2(-(bv - av), bu - au);
    separator.add(cup); cups.push(cup);
    prints.preview?.cup(cup, cups.length - 1);
    if (!customTrays) build(portion.dieline, cup, portionFrame(portion), portionMaterials, portionJoints);
  }
  for (const j of portionJoints) turn(j, portion.folded[j.key]);

  let fold = 1;
  function pose(t: number) {
    fold = t;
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
    separator.position.y = T - cupFloor + .1 + placed.drop * 1100;
    const f = flipAt(t);
    root.rotation.z = Math.PI * (1 - f);
    root.position.y = T * (1 - f) + Math.sin(Math.PI * f) * (halfWidth + 12);
  }

  return {
    root,
    ready: Promise.all([outsideReady, insideReady]),
    poses: {
      flat: {t: 0, pos: [0, 2300, -760], target: [0, 0, 40]},
      open: {t: OPEN_T, pos: prints.preview ? [290, 975, -990] : [700, 700, -1150], target: [0, 140, 40]},
      closed: {t: 1, pos: [470, 360, -640], target: [0, 22, 0]},
      top: {t: prints.preview ? OPEN_T : 1, pos: [0, 1150, -260], target: [0, 30, 0]}
    },
    pathPose: t => pathPose(PATH, t),
    shadowCentre: [0, .04, 180],
    pose,
    setFinish(mode) {
      const gloss = mode === 'gloss';
      Object.assign(outside, {roughness: gloss ? .34 : .62, clearcoat: gloss ? .7 : 0, clearcoatRoughness: gloss ? .12 : .2});
    },
    setInside(mode) {
      insideMode = mode;
      inside.map = mode === 'print' ? insideTex : null;
      inside.color.set(mode === 'print' ? 0xffffff : BOARD[mode]);
      inside.roughness = mode === 'print' ? .78 : .92;
      inside.needsUpdate = true;
      edge.map?.dispose(); edge.map = fluteTexture(BOARD[mode], aniso); edge.needsUpdate = true;
    },
    setSeparator(on) { separatorOn = on && !!prints.separatorUrl; pose(fold); },
    dispose() {
      [outside, inside, edge, ...separatorMaterials, portionPrint, portionBack].forEach(m => m.dispose());
      [outside.map, insideTex, edge.map, separatorPrint.map, separatorEdge.map, portionPrint.map].forEach(t => t?.dispose());
    }
  };
}
