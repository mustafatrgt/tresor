import * as THREE from 'three';
import {PT_MM, ease} from '@/lib/packaging/kaleido-dieline';
import {
  BAG_HOLES_MM, BAG_MM, BAG_OPEN_DEPTH_MM as G, BAG_ORIGIN, BAG_PAPER_MM as T, BAG_SHEET, bagAngles, bagPiece, bagPieceAt, castleAt, handleAt, type BagKey
} from '@/lib/packaging/palais-bag-dieline';
import {palaisModel, type PalaisPrints} from './palais-model';
import {applyFoil, build, foilTexture, loadTexture, pathPose, turn, type Frame, type Joint, type Kit, type Model, type V3} from './parts';

/**
 * The Votre Palais carrier bag: two printed pieces, front and back, that stand up from flat, turn their top band
 * over inside, fold their gussets round into the sides and their flaps in under the bottom. A thick bordo rope
 * handle runs through each face's two holes, knotted inside. Last, the Votre Palais castle box it carries, folded
 * and closed, is lowered in (`castle`, its prints). The bag stands on the floor at the origin, its front facing −z,
 * the castle's decorated facade behind it.
 */

/** A piece's own frame: its face's foot centre at the origin, print side (outside) down at y = 0, up the face +z. */
const FRAME: Frame = {
  x: u => (u - BAG_ORIGIN.u) * PT_MM,
  z: v => (v - BAG_ORIGIN.v) * PT_MM,
  uv: (u, v) => [(u - BAG_SHEET.u) / BAG_SHEET.width, (v - BAG_SHEET.v) / BAG_SHEET.height],
  thickness: T, pivot: 0
};
// Physical colours, not UI ones: the print's plain bordo ground, sampled from the colour-managed render, is printed
// on the paper's back too (no pattern) and shows on its cut edges; the rope a deeper bordo than it.
const GROUND = '#691129', ROPE = '#4c0e20';
const {height: H} = BAG_MM;

/** Where each piece lies flat (print up, side by side as the camera sees them) and where it stands in the bag. */
type Place = {flat: THREE.Matrix4; stand: THREE.Matrix4};
const basis = (x: V3, y: V3, z: V3, at: V3) => new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).setPosition(...at);
// Seen from the front (−z) the face's u runs to −x; its inside (+y in the frame) faces into the bag.
const centre: [number, number] = [((BAG_SHEET.u + BAG_SHEET.width / 2) - BAG_ORIGIN.u) * PT_MM, ((BAG_SHEET.v + BAG_SHEET.height / 2) - BAG_ORIGIN.v) * PT_MM];
const PLACES: Place[] = [
  {flat: basis([-1, 0, 0], [0, -1, 0], [0, 0, 1], [300 + centre[0], T + .05, -centre[1]]), stand: basis([-1, 0, 0], [0, 0, 1], [0, 1, 0], [0, .05, -G / 2])},
  {flat: basis([-1, 0, 0], [0, -1, 0], [0, 0, 1], [-300 + centre[0], T + .05, -centre[1]]), stand: basis([1, 0, 0], [0, 0, -1], [0, 1, 0], [0, .05, G / 2])}
];

/** The camera's path while the bag makes itself: over the flat pieces, round to the front as it stands. */
const PATH: [number, V3, V3][] = [
  [0, [0, 1900, -650], [0, 0, 0]],
  [.3, [520, 760, -1000], [0, 160, 0]],
  [.46, [-700, 620, -760], [0, 160, 0]],
  [.62, [-560, 520, -700], [0, 120, 0]],
  [.74, [420, 700, -900], [0, 200, 0]],
  [1, [460, 420, -980], [0, 220, 0]]
];

/** A twisted cord: faint diagonal strands, repeated along the rope, for its colour and its relief. */
function cordTexture(aniso: number) {
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 32;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, 64, 32);
  g.strokeStyle = '#ffffff'; g.lineWidth = 7;
  for (let x = -64; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 32); g.stroke(); }
  g.strokeStyle = '#6a6a6a'; g.lineWidth = 2;
  for (let x = -56; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 32); g.stroke(); }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = aniso;
  return tex;
}

/**
 * One rope handle on the face at `side` −1 (front) or +1 (back): from a knot inside, out through one hole, up in a
 * loop over the bag's top and down through the other hole to a knot inside.
 */
function handleGeometry(side: -1 | 1) {
  const R = 3.2, [a, b] = BAG_HOLES_MM.across, y = BAG_HOLES_MM.up, face = side * G / 2;
  const out = (d: number) => face + side * d;
  // The face's u runs to −x seen from the front: its holes land at −across there, at +across on the back.
  const xa = -side * a, xb = -side * b;
  const leg = (x: number): THREE.Vector3[] => [
    new THREE.Vector3(x, y, out(-9)), new THREE.Vector3(x, y, out(4)), new THREE.Vector3(x * .99, y + 22, out(9)),
    new THREE.Vector3(x * .9, H + 45, out(9)), new THREE.Vector3(x * .62, H + 105, out(6))
  ];
  const points = [...leg(xa), new THREE.Vector3(0, H + 122, out(4)), ...leg(xb).reverse()];
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const tube = new THREE.TubeGeometry(curve, 240, R, 14);
  // Overhand knots inside, against the face: a little wider than the hole, so the rope cannot pull through.
  const knot = (x: number) => new THREE.SphereGeometry(R * 2.1, 20, 14).scale(1, .9, .75).translate(x, y, out(-9 - R * 1.2));
  return {tube, knots: [knot(xa), knot(xb)], length: curve.getLength()};
}

export function palaisBagModel(kit: Kit, prints: {outsideUrl: string; castle?: PalaisPrints}): Model {
  const {scene, aniso, paper} = kit;
  const outside = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .3, clearcoatRoughness: .2});
  const inside = new THREE.MeshStandardMaterial({color: GROUND, roughness: .8, bumpMap: paper, bumpScale: .3});
  const edge = new THREE.MeshStandardMaterial({color: GROUND, roughness: .8});
  const foils: THREE.Texture[] = [];
  const ready = loadTexture(kit, prints.outsideUrl).then(tex => {
    if (!tex) return;
    const foil = foilTexture(tex.image as HTMLImageElement, aniso); foils.push(foil.surface, foil.glow, foil.relief);
    outside.map = tex; applyFoil(outside, foil);
  });

  const root = new THREE.Group(); scene.add(root);
  const joints: Joint<BagKey>[] = [];
  const pieces = PLACES.map((place, i) => {
    const piece = new THREE.Group(); piece.matrixAutoUpdate = false;
    build(bagPiece(i === 0 ? 1 : 2), piece, FRAME, [outside, inside, edge], joints);
    root.add(piece);
    return {piece, place};
  });

  /* The rope handles, a group each, lowered through the holes. */
  const cord = cordTexture(aniso);
  const rope = new THREE.MeshStandardMaterial({color: ROPE, roughness: .88, map: cord, bumpMap: cord, bumpScale: 1.2});
  const handles = ([-1, 1] as const).map(side => {
    const {tube, knots, length} = handleGeometry(side);
    const group = new THREE.Group();
    const ropeMesh = new THREE.Mesh(tube, rope);
    // About one twist every 7 mm along the rope.
    cord.repeat.set(Math.round(length / 7), 1);
    group.add(ropeMesh, ...knots.map(k => new THREE.Mesh(k, rope)));
    group.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; });
    root.add(group);
    return group;
  });

  /* The castle box: its own model, posed folded with its cake boxes in and its cover sealed, kept apart from `root`
     so the camera frames the bag, not the box held above it on its way in. */
  const hold = new THREE.Group(); hold.visible = false; scene.add(hold);
  const castle = prints.castle ? palaisModel({...kit, scene: hold}, prints.castle) : null;
  castle?.pose(1); castle?.setReveal?.(0);

  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), s = new THREE.Vector3();
  function pose(t: number) {
    const angles = bagAngles(t);
    for (const j of joints) turn(j, angles[j.key as BagKey]);
    pieces.forEach(({piece, place}, i) => {
      const k = bagPieceAt(t, i as 0 | 1);
      place.flat.decompose(p0, q0, s); place.stand.decompose(p1, q1, s);
      // Lifted on its way, so it swings clear of the floor as it turns upright.
      piece.position.lerpVectors(p0, p1, ease(k)).y += Math.sin(Math.PI * k) * 160;
      piece.quaternion.slerpQuaternions(q0, q1, k);
      piece.updateMatrix();
    });
    handles.forEach((group, i) => {
      const {shown, drop} = handleAt(t, i as 0 | 1);
      group.visible = shown;
      group.position.y = 220 * drop ** 2;
    });
    const placed = castleAt(t);
    hold.visible = !!castle && placed.shown;
    // On the bag's bottom: its flaps, three layers of paper.
    hold.position.y = 3 * T + .2 + 520 * placed.drop ** 2;
  }

  return {
    root,
    ready: Promise.all([ready, castle?.ready]),
    poses: {
      flat: {t: 0, pos: [0, 1900, -650], target: [0, 0, 0]},
      open: {t: 1, pos: [-220, 1150, -420], target: [0, 170, 0]},
      closed: {t: 1, pos: [460, 420, -980], target: [0, 220, 0]},
      top: {t: 1, pos: [0, 1300, -260], target: [0, 200, 0]}
    },
    pathPose: t => pathPose(PATH, t),
    shadowCentre: [0, .04, 0],
    pose,
    setFinish(mode) {
      const gloss = mode === 'gloss';
      Object.assign(outside, {roughness: gloss ? .34 : .62, clearcoat: gloss ? .7 : 0, clearcoatRoughness: gloss ? .12 : .2});
      castle?.setFinish(mode);
    },
    dispose() {
      castle?.dispose();
      [outside, inside, edge, rope].forEach(m => m.dispose());
      [outside.map, cord, ...foils].forEach(t => t?.dispose());
    }
  };
}
