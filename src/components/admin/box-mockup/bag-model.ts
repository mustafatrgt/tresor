import * as THREE from 'three';
import {PT_MM, ease} from '@/lib/packaging/kaleido-dieline';
import {BAG_PAPER_MM as T, bagAngles, bagPieceAt, bagTuck, carriedAt, handleAt, type Bag, type BagKey} from '@/lib/packaging/bag-dieline';
import {kaleidoModel, type KaleidoPrints} from './kaleido-model';
import {palaisModel, type PalaisPrints} from './palais-model';
import {applyFoil, build, foilTexture, type FoilArea, loadTexture, pathPose, turn, type Frame, type Joint, type Kit, type Model, type V3} from './parts';

/**
 * A Trésor carrier bag (`bag`, from its knife): two printed pieces, front and back, that stand up from flat, turn
 * their top band over inside, fold their gussets round into the sides and their flaps in under the bottom. A thick
 * bordo rope handle runs through each face's two holes, knotted inside. Last, what it carries, if anything, folded
 * and closed, is lowered in: `castle`, the Votre Palais castle box (its prints), or `boxes`, Kaleido-die boxes
 * (Kaleido, Fiesta, Dolce), lying flat, stacked. The bag stands on the floor at the
 * origin, its front facing −z.
 */

// Physical colours, not UI ones: the prints' plain bordo ground, sampled from the colour-managed render, is printed
// on the paper's back too (no pattern) and shows on its cut edges; the rope a deeper bordo than it.
const GROUND = '#691129', ROPE = '#4c0e20';

/**
 * Where its logo lies in each bag's print, as fractions of the texture. Only the TRÉSOR logo (the word and L'ART
 * D'OFFRIR under it) is gold foil; the prints' other gold lines are gold ink under a raised clear gloss.
 * palais-canta-dis.jpg (3969 × 3437 px): x 1350 to 1980, y 1585 to 1795, the foil pressed in.
 * ortak-canta-dis.jpg (4957 × 4110 px): x 1040 to 1935, y 1475 to 1775, the foil embossed (the knife's KABARTMA plate).
 */
export const BAG_LOGOS = {
  palais: {left: 1350 / 3969, right: 1980 / 3969, top: 1585 / 3437, bottom: 1795 / 3437},
  shared: {left: 1040 / 4957, right: 1935 / 4957, top: 1475 / 4110, bottom: 1775 / 4110, raised: true}
} satisfies Record<string, FoilArea>;

type Place = {flat: THREE.Matrix4; stand: THREE.Matrix4};
const basis = (x: V3, y: V3, z: V3, at: V3) => new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)).setPosition(...at);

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
function handleGeometry(bag: Bag, side: -1 | 1) {
  // The face there, set back with the gussets' tuck.
  const H = bag.mm.height, R = 3.2, [a, b] = bag.holesMm.across, y = bag.holesMm.up, face = side * bag.tuckedDepth(bag.tuck);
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

export function bagModel(kit: Kit, bag: Bag, prints: {outsideUrl: string; logo?: FoilArea; castle?: PalaisPrints; boxes?: KaleidoPrints[]}): Model {
  const {scene, aniso, paper} = kit;
  const {sheet, origin} = bag, {width: W, height: H} = bag.mm;
  /** A piece's own frame: its face's foot centre at the origin, print side (outside) down at y = 0, up the face +z. */
  const FRAME: Frame = {
    x: u => (u - origin.u) * PT_MM,
    z: v => (v - origin.v) * PT_MM,
    uv: bag.uv,
    thickness: T, pivot: 0
  };
  /** Where each piece lies flat (print up, side by side as the camera sees them) and where it stands in the bag. */
  // Seen from the front (−z) the face's u runs to −x; its inside (+y in the frame) faces into the bag.
  const centre: [number, number] = [((sheet.u + sheet.width / 2) - origin.u) * PT_MM, ((sheet.v + sheet.height / 2) - origin.v) * PT_MM];
  const apart = sheet.width * PT_MM / 2 + 20;
  const PLACES: Place[] = [
    {flat: basis([-1, 0, 0], [0, -1, 0], [0, 0, 1], [apart + centre[0], T + .05, -centre[1]]), stand: basis([-1, 0, 0], [0, 0, 1], [0, 1, 0], [0, .05, 0])},
    {flat: basis([-1, 0, 0], [0, -1, 0], [0, 0, 1], [-apart + centre[0], T + .05, -centre[1]]), stand: basis([1, 0, 0], [0, 0, -1], [0, 1, 0], [0, .05, 0])}
  ];
  /** The camera's distance, scaled to the bag: the Votre Palais bag (430 mm across, its sheet 560) is the measure. */
  const k = Math.max(W / 430, H / 360), kFlat = sheet.width * PT_MM / 560;
  const at = (p: V3, f = k): V3 => [p[0] * f, p[1] * f, p[2] * f];
  /** The camera's path while the bag makes itself: over the flat pieces, round to the front as it stands. */
  const PATH: [number, V3, V3][] = [
    [0, at([0, 1900, -650], kFlat), [0, 0, 0]],
    [.3, at([520, 760, -1000]), at([0, 160, 0])],
    [.46, at([-700, 620, -760]), at([0, 160, 0])],
    [.62, at([-560, 520, -700]), at([0, 120, 0])],
    [.74, at([420, 700, -900]), at([0, 200, 0])],
    [1, at([460, 420, -980]), at([0, 220, 0])]
  ];
  const outside = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .3, clearcoatRoughness: .2});
  const inside = new THREE.MeshStandardMaterial({color: GROUND, roughness: .8, bumpMap: paper, bumpScale: .3});
  const edge = new THREE.MeshStandardMaterial({color: GROUND, roughness: .8});
  const foils: THREE.Texture[] = [];
  let spot: THREE.Texture | null = null, glossy = false;
  function finish() {
    // Gloss lamination coats the whole bag; matte leaves only the raised gloss on the lines (its map), if any.
    Object.assign(outside, {roughness: glossy ? .34 : .62, clearcoat: glossy ? .7 : spot ? 1 : 0, clearcoatRoughness: glossy ? .12 : .04});
    outside.clearcoatMap = glossy ? null : spot; outside.needsUpdate = true;
  }
  const ready = loadTexture(kit, prints.outsideUrl).then(tex => {
    if (!tex) return;
    const foil = foilTexture(tex.image as HTMLImageElement, aniso, 2048, prints.logo); foils.push(foil.surface, foil.glow, foil.relief, ...(foil.gloss ? [foil.gloss] : []));
    outside.map = tex; applyFoil(outside, foil); spot = foil.gloss ?? null; finish();
  });

  const root = new THREE.Group(); scene.add(root);
  const joints: Joint<BagKey>[] = [];
  const pieces = PLACES.map((place, i) => {
    const piece = new THREE.Group(); piece.matrixAutoUpdate = false;
    build(bag.piece(i === 0 ? 1 : 2), piece, FRAME, [outside, inside, edge], joints);
    root.add(piece);
    return {piece, place};
  });

  /*
   * The gussets' tuck, shaped by the knife's creases (`tuckOffset`): every panel is finely meshed (`bend`), and each
   * of its points is moved, in the standing piece's own frame, from where the plain folds put it.
   */
  const jointOf = new Map(joints.map(j => [j.holder as THREE.Object3D, j]));
  const fold = (j: Joint<BagKey>, angle: number) => new THREE.Matrix4().makeTranslation(j.origin)
    .multiply(new THREE.Matrix4().makeRotationAxis(j.axis, angle)).multiply(new THREE.Matrix4().makeTranslation(-j.origin.x, -j.origin.y, -j.origin.z));
  const shaped = pieces.flatMap(({piece}) => {
    const out: {mesh: THREE.Mesh; chain: Joint<BagKey>[]; position: Float32Array}[] = [];
    piece.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      const chain: Joint<BagKey>[] = [];
      for (let a = o.parent; a && a !== piece; a = a.parent) { const j = jointOf.get(a); if (j) chain.unshift(j); }
      out.push({mesh: o, chain, position: Float32Array.from((o.geometry as THREE.BufferGeometry).attributes.position.array)});
    });
    return out;
  });
  let tucked = -1;
  const v = new THREE.Vector3(), plain = new THREE.Matrix4(), back = new THREE.Matrix4();
  function tuck(top: number, angles: Record<BagKey, number>) {
    if (Math.abs(top - tucked) < 1e-6) return;
    tucked = top;
    for (const {mesh, chain, position} of shaped) {
      plain.identity(); for (const j of chain) plain.multiply(fold(j, angles[j.key]));
      back.copy(plain).invert();
      const g = mesh.geometry as THREE.BufferGeometry, pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = position[3 * i] / PT_MM + origin.u, z = position[3 * i + 2];
        // Height above the foot: the band turned over inside lies as far below the top as it reaches above it.
        const [dx, dy] = bag.tuckOffset(u, z <= H ? z : 2 * H - z, top);
        v.fromArray(position, 3 * i).applyMatrix4(plain);
        v.x += dx; v.y += dy;
        v.applyMatrix4(back); pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
    }
  }

  /* The rope handles, a group each, lowered through the holes. */
  const cord = cordTexture(aniso);
  const rope = new THREE.MeshStandardMaterial({color: ROPE, roughness: .88, map: cord, bumpMap: cord, bumpScale: 1.2});
  const handles = ([-1, 1] as const).map(side => {
    const {tube, knots, length} = handleGeometry(bag, side);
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
  /*
   * Kaleido-die boxes, closed, lying flat as they must (cakes inside), stacked one on another from the first up,
   * each centred over the bag's bottom.
   */
  const boxes = (prints.boxes ?? []).map(print => {
    const holder = new THREE.Group();
    const model = kaleidoModel({...kit, scene: holder}, print);
    model.pose(1);
    hold.add(holder);
    return {model, holder};
  });
  const box3 = new THREE.Box3(), mid = new THREE.Vector3();
  // Measured by the box itself (`root`), not the parts its model keeps apart to lower in.
  boxes.reduce((floor, {holder, model}) => {
    holder.updateMatrixWorld(true); box3.setFromObject(model.root); box3.getCenter(mid);
    holder.position.set(-mid.x, floor - box3.min.y, -mid.z);
    return floor + box3.max.y - box3.min.y;
  }, 0);

  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), s = new THREE.Vector3();
  const stood = new THREE.Matrix4();
  function pose(t: number) {
    const angles = bagAngles(t), top = bagTuck(t) * bag.tuck;
    for (const j of joints) turn(j, angles[j.key as BagKey]);
    tuck(top, angles);
    // Each face above its crease stands set back by the tuck; the strip below leans out to the bottom's edge.
    pieces.forEach(({piece, place}, i) => {
      const k = bagPieceAt(t, i as 0 | 1);
      stood.copy(place.stand).setPosition(0, .05, (i === 0 ? -1 : 1) * bag.tuckedDepth(top));
      place.flat.decompose(p0, q0, s); stood.decompose(p1, q1, s);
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
    const placed = carriedAt(t);
    hold.visible = (!!castle || boxes.length > 0) && placed.shown;
    // On the bag's bottom: its flaps, three layers of paper.
    hold.position.y = 3 * T + .2 + 520 * placed.drop ** 2;
  }

  return {
    root,
    ready: Promise.all([ready, castle?.ready, ...boxes.map(b => b.model.ready)]),
    poses: {
      flat: {t: 0, pos: at([0, 1900, -650], kFlat), target: [0, 0, 0]},
      open: {t: 1, pos: at([-220, 1150, -420]), target: at([0, 170, 0])},
      closed: {t: 1, pos: at([460, 420, -980]), target: at([0, 220, 0])},
      top: {t: 1, pos: at([0, 1300, -260]), target: at([0, 200, 0])}
    },
    pathPose: t => pathPose(PATH, t),
    shadowCentre: [0, .04, 0],
    pose,
    setFinish(mode) {
      glossy = mode === 'gloss'; finish();
      castle?.setFinish(mode);
      boxes.forEach(b => b.model.setFinish(mode));
    },
    dispose() {
      castle?.dispose();
      boxes.forEach(b => b.model.dispose());
      [outside, inside, edge, rope].forEach(m => m.dispose());
      [outside.map, cord, ...foils].forEach(t => t?.dispose());
    }
  };
}
