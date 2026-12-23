import * as THREE from 'three';
import {PT_MM, flipAt} from '@/lib/packaging/kaleido-dieline';
import {
  CAKE_BOX, CAKE_BOX_MM, CAKE_BOX_SHEET, COVER_BOARD_MM, COVER_DIELINE, COVER_SHEET, PALAIS_BAYS, PALAIS_BOARD_MM as T,
  PALAIS_COLUMNS, PALAIS_DIELINE, PALAIS_MM, PALAIS_ORIGIN, PALAIS_SHEET, PALAIS_TIER, SUPPORTED_BAYS, cakeBoxAt, coverAt,
  palaisAngles, revealAt, supportAt, type PalaisKey
} from '@/lib/packaging/palais-dieline';
import {applyFoil, build, foilTexture, loadTexture, pathPose, turn, type Frame, type Joint, type Kit, type Model, type V3} from './parts';

/**
 * The Votre Palais castle: one net of rigid board folded into a stepped castle, the floor's centre on the floor at
 * the origin, the decorated facade facing −z and the message facade +z. A thin printed cover is glued over the
 * message facade; its window leaves and banner open (`setReveal`) to show the photos and message under them.
 * Five cake boxes, printed outside, are lowered into the open tops, the raised ones onto support stands. Each
 * cake box stands in a clear PET cube with a tuck lid, taller than it so the cake fits, sealing the cake from the air.
 */

const X = (u: number) => (u - PALAIS_ORIGIN.u) * PT_MM;
const Z = (v: number) => (v - PALAIS_ORIGIN.v) * PT_MM;
const NET_FRAME: Frame = {
  x: X, z: Z,
  uv: (u, v) => [(u - PALAIS_SHEET.u) / PALAIS_SHEET.width, (v - PALAIS_SHEET.v) / PALAIS_SHEET.height],
  thickness: T, pivot: 0
};
const COVER_FRAME: Frame = {
  x: X, z: Z,
  uv: (u, v) => [(u - COVER_SHEET.u) / COVER_SHEET.width, (v - COVER_SHEET.v) / COVER_SHEET.height],
  thickness: COVER_BOARD_MM, pivot: 0
};
// The prints' plain ground colours, sampled from the colour-managed renders (physical colours, not UI ones).
const GROUND = '#761c33', CAKE_GROUND = '#731933';

/** The camera's path while the castle folds itself: over the net, round the back for the cover, high for the tops. */
const PATH: [number, V3, V3][] = [
  [0, [0, 2300, -700], [0, 0, 0]],
  [.14, [300, 1900, -950], [0, 0, 0]],
  [.44, [820, 760, -900], [0, 100, 0]],
  [.6, [880, 640, 760], [0, 100, 0]],
  [.7, [520, 1050, 820], [0, 110, 0]],
  [.8, [240, 1300, -640], [0, 110, 0]],
  [1, [520, 330, -820], [0, 110, 0]]
];

/** A cake box: open, printed outside (base and walls), plain inside; its base's centre at the group's origin. */
function cakeBoxGeometry() {
  const a = CAKE_BOX_MM.width / 2, b = CAKE_BOX_MM.depth / 2, h = CAKE_BOX_MM.height, w = .8, floor = .6;
  const groups = [0, 1].map(() => ({p: [] as number[], uv: [] as number[]}));
  const uvOf = (u: number, v: number) => [(u - CAKE_BOX_SHEET.u) / CAKE_BOX_SHEET.width, (v - CAKE_BOX_SHEET.v) / CAKE_BOX_SHEET.height];
  /** A quad seen from its front: bottom-left, bottom-right, top-right, top-left; uv the same corners on the print. */
  const quad = (group: 0 | 1, corners: V3[], uvs: number[][] = [[0, 0], [0, 0], [0, 0], [0, 0]]) => {
    for (const k of [0, 1, 2, 0, 2, 3]) { groups[group].p.push(...corners[k]); groups[group].uv.push(...uvs[k]); }
  };
  const {u0, u1, v0, v1} = CAKE_BOX.base, reach = CAKE_BOX.wall;
  const ia = a - w, ib = b - w;
  // The print outside, the walls folded up away from it: seen from below, its u runs to +x and its v to +z.
  quad(0, [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], [uvOf(u0, v0), uvOf(u1, v0), uvOf(u1, v1), uvOf(u0, v1)]);
  quad(0, [[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], [uvOf(u0, v1), uvOf(u1, v1), uvOf(u1, v1 + reach), uvOf(u0, v1 + reach)]);
  quad(0, [[a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]], [uvOf(u1, v0), uvOf(u0, v0), uvOf(u0, v0 - reach), uvOf(u1, v0 - reach)]);
  quad(0, [[-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b]], [uvOf(u0, v0), uvOf(u0, v1), uvOf(u0 - reach, v1), uvOf(u0 - reach, v0)]);
  quad(0, [[a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b]], [uvOf(u1, v1), uvOf(u1, v0), uvOf(u1 + reach, v0), uvOf(u1 + reach, v1)]);
  // Plain inside: the floor, four walls, the rim where the walls fold over.
  quad(1, [[ia, floor, -ib], [-ia, floor, -ib], [-ia, floor, ib], [ia, floor, ib]]);
  quad(1, [[ia, floor, ib], [-ia, floor, ib], [-ia, h, ib], [ia, h, ib]]);
  quad(1, [[-ia, floor, -ib], [ia, floor, -ib], [ia, h, -ib], [-ia, h, -ib]]);
  quad(1, [[ia, floor, -ib], [ia, floor, ib], [ia, h, ib], [ia, h, -ib]]);
  quad(1, [[-ia, floor, ib], [-ia, floor, -ib], [-ia, h, -ib], [-ia, h, ib]]);
  quad(1, [[a, h, -b], [-a, h, -b], [-ia, h, -ib], [ia, h, -ib]]);
  quad(1, [[-a, h, b], [a, h, b], [ia, h, ib], [-ia, h, ib]]);
  quad(1, [[a, h, b], [a, h, -b], [ia, h, -ib], [ia, h, ib]]);
  quad(1, [[-a, h, -b], [-a, h, b], [-ia, h, ib], [-ia, h, -ib]]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(groups.flatMap(g => g.p), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(groups.flatMap(g => g.uv), 2));
  geo.addGroup(0, groups[0].p.length / 3, 0);
  geo.addGroup(groups[0].p.length / 3, groups[1].p.length / 3, 1);
  geo.computeVertexNormals();
  return geo;
}

export type PalaisPrints = {palaisPreview?: {
  dessert(box:THREE.Mesh,index:number,dimensions:typeof CAKE_BOX_MM):void;
  bindMessage(texture:THREE.Texture):void;
}; outsideUrl: string; coverUrl?: string; cakeBoxUrl?: string};

export function palaisModel(kit: Kit, prints: PalaisPrints): Model {
  const {scene, aniso, paper} = kit;
  const outside = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .35, clearcoatRoughness: .2});
  const inside = new THREE.MeshStandardMaterial({color: GROUND, roughness: .85, bumpMap: paper, bumpScale: .4});
  // The print is laminated over the board and wrapped round it: no board shows, edges and backs are its bordo.
  const edge = new THREE.MeshStandardMaterial({color: GROUND, roughness: .85});
  const coverOut = new THREE.MeshPhysicalMaterial({roughness: .62, bumpMap: paper, bumpScale: .3, clearcoatRoughness: .2});
  const coverBack = new THREE.MeshStandardMaterial({color: GROUND, roughness: .85, bumpMap: paper, bumpScale: .3});
  // The banner fades once torn off: its own materials, transparent.
  const bannerOut = coverOut.clone(), bannerBack = coverBack.clone();
  bannerOut.transparent = bannerBack.transparent = true;
  const cakePrint = new THREE.MeshStandardMaterial({roughness: .8, bumpMap: paper, bumpScale: .3});
  const cakePlain = new THREE.MeshStandardMaterial({color: CAKE_GROUND, roughness: .85, bumpMap: paper, bumpScale: .3});

  // Every gold line is foil: metal, smoother than the board, catching the light as the view turns.
  const foils: THREE.Texture[] = [];
  const printWithFoil = (tex: THREE.Texture | null, materials: THREE.MeshStandardMaterial[]) => {
    if (!tex) return;
    const foil = foilTexture(tex.image as HTMLImageElement, aniso); foils.push(foil.surface, foil.glow, foil.relief);
    for (const m of materials) { m.map = tex; applyFoil(m, foil); }
  };
  const outsideReady = loadTexture(kit, prints.outsideUrl).then(tex => { if(tex) prints.palaisPreview?.bindMessage(tex); printWithFoil(tex, [outside]); });
  const coverReady = prints.coverUrl ? loadTexture(kit, prints.coverUrl).then(tex => printWithFoil(tex, [coverOut, bannerOut])) : Promise.resolve();
  if (prints.cakeBoxUrl) loadTexture(kit, prints.cakeBoxUrl).then(tex => printWithFoil(tex, [cakePrint]));

  const root = new THREE.Group(); scene.add(root);
  const joints: Joint<PalaisKey>[] = [];
  build(PALAIS_DIELINE, root, NET_FRAME, [outside, inside, edge], joints);
  const halfWidth = PALAIS_SHEET.width / 2 * PT_MM;

  /* The cover, glued on the message facade's outside: built in the facade's own (flat sheet) frame. */
  const cover = new THREE.Group(), coverJoints: Joint<PalaisKey>[] = [];
  const glued = -(COVER_BOARD_MM + .05);
  if (prints.coverUrl) {
    joints.find(j => j.key === 'back')!.holder.add(cover);
    build(COVER_DIELINE, cover, COVER_FRAME, [coverOut, coverBack, coverBack], coverJoints);
  }
  const leaves = coverJoints.filter(j => j.key === 'door'), banner = coverJoints.find(j => j.key === 'banner');
  if (banner) (banner.holder.children[0] as THREE.Mesh).material = [bannerOut, bannerBack, bannerBack];

  /* The cake boxes, one per bay, their tops a little under the bay's top; lowered in from above the view. */
  const cakes = new THREE.Group(); scene.add(cakes);
  const cakeGeo = cakeBoxGeometry(), innerDepth = PALAIS_MM.depth - 2 * T - .6;
  // The clear PET cube round each cake box: a hair larger, and tall enough for the cake above the box's rim.
  const PET = {gap: .6, headroom: 32, tuck: 14};
  const pet = {w: CAKE_BOX_MM.width + 2 * PET.gap, d: CAKE_BOX_MM.depth + 2 * PET.gap, h: CAKE_BOX_MM.height + PET.headroom};
  const petGeo = new THREE.BoxGeometry(pet.w, pet.h, pet.d).translate(0, pet.h / 2 - .3, 0);
  const petMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: .14, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .03,
    envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false
  });
  // Its folds and the lid's tuck flap, inside the front wall, catch the light as faint white lines.
  const petEdges = new THREE.EdgesGeometry(petGeo);
  const tuck = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-pet.w / 2, pet.h - .3 - PET.tuck, -pet.d / 2 + .4), new THREE.Vector3(pet.w / 2, pet.h - .3 - PET.tuck, -pet.d / 2 + .4)
  ]);
  const petLine = new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: .55, depthWrite: false});
  const boxes = PALAIS_COLUMNS.map((tiers, i) => {
    const box = new THREE.Mesh(cakeGeo, [cakePrint, cakePlain]);
    box.castShadow = box.receiveShadow = true;
    box.scale.z = Math.min(1, innerDepth / CAKE_BOX_MM.depth);
    const top = tiers * PALAIS_TIER * PT_MM;
    box.position.set(X((PALAIS_BAYS[i] + PALAIS_BAYS[i + 1]) / 2), Math.max(T + .1, top - CAKE_BOX_MM.height - 1), 0);
    box.userData.rest = box.position.y;
    const sleeve = new THREE.Mesh(petGeo, petMaterial);
    sleeve.renderOrder = 2;
    box.add(sleeve, new THREE.LineSegments(petEdges, petLine), new THREE.LineSegments(tuck, petLine));
    prints.palaisPreview?.dessert(box,i,CAKE_BOX_MM);
    cakes.add(box);
    return box;
  });

  /* Support stands under the raised bays' cake boxes: a board column with a top, open below, from the floor up. */
  const standMaterial = new THREE.MeshStandardMaterial({color: GROUND, roughness: .85, bumpMap: paper, bumpScale: .4});
  const stands = SUPPORTED_BAYS.map(bay => {
    const width = (PALAIS_BAYS[bay + 1] - PALAIS_BAYS[bay]) * PT_MM - 1.5, depth = innerDepth, height = boxes[bay].userData.rest - T;
    const stand = new THREE.Group();
    const slab = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), standMaterial);
      mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true;
      stand.add(mesh);
    };
    slab(width, T, depth, 0, height - T / 2, 0);
    slab(width, height - T, T, 0, (height - T) / 2, (depth - T) / 2);
    slab(width, height - T, T, 0, (height - T) / 2, -(depth - T) / 2);
    slab(T, height - T, depth - 2 * T, (width - T) / 2, (height - T) / 2, 0);
    slab(T, height - T, depth - 2 * T, -(width - T) / 2, (height - T) / 2, 0);
    stand.position.set(X((PALAIS_BAYS[bay] + PALAIS_BAYS[bay + 1]) / 2), T, 0);
    stand.userData = {rest: T, bay};
    cakes.add(stand);
    return stand;
  });

  function pose(t: number) {
    const angles = palaisAngles(t);
    for (const j of joints) turn(j, angles[j.key as keyof typeof angles]);
    const placed = coverAt(t);
    cover.visible = placed.shown;
    // Brought in from behind the castle, slowing as it meets the facade.
    cover.position.y = glued - 180 * (1 - placed.settle) ** 2;
    stands.forEach(stand => {
      const {shown, drop} = supportAt(t, stand.userData.bay);
      stand.visible = shown;
      stand.position.y = stand.userData.rest + 900 * drop ** 3;
    });
    boxes.forEach((box, i) => {
      const {shown, drop} = cakeBoxAt(t, i);
      box.visible = shown;
      box.position.y = box.userData.rest + 900 * drop ** 3;
    });
    const f = flipAt(t);
    root.rotation.z = Math.PI * (1 - f);
    root.position.y = T * (1 - f) + Math.sin(Math.PI * f) * (halfWidth + 12);
  }

  return {
    root,
    ready: Promise.all([outsideReady, coverReady]),
    poses: {
      flat: {t: 0, pos: [0, 2300, -700], target: [0, 0, 0], reveal: 0},
      open: {t: 1, pos: [-560, 330, 900], target: [0, 110, 0], reveal: 1},
      closed: {t: 1, pos: [520, 330, -820], target: [0, 110, 0], reveal: 0},
      top: {t: 1, pos: [0, 1250, -420], target: [0, 110, 0]}
    },
    pathPose: t => pathPose(PATH, t),
    shadowCentre: [0, .04, 0],
    pose,
    setFinish(mode) {
      const gloss = mode === 'gloss';
      for (const m of [outside, coverOut, bannerOut]) Object.assign(m, {roughness: gloss ? .34 : .62, clearcoat: gloss ? .7 : 0, clearcoatRoughness: gloss ? .12 : .2});
    },
    setReveal(k) {
      const r = revealAt(k);
      leaves.forEach((leaf, i) => turn(leaf, r.door(i >> 1)));
      if (!banner) return;
      turn(banner, r.banner);
      // Torn free, it drops away from the facade and fades.
      banner.pivot.position.add(new THREE.Vector3(0, -60 * r.bannerGone, -90 * r.bannerGone ** 2));
      bannerOut.opacity = bannerBack.opacity = 1 - r.bannerGone;
      banner.pivot.visible = r.bannerGone < .995;
    },
    dispose() {
      [petGeo, petEdges, tuck].forEach(g => g.dispose());
      [outside, inside, edge, standMaterial, petMaterial, petLine, coverOut, coverBack, bannerOut, bannerBack, cakePrint, cakePlain].forEach(m => m.dispose());
      [outside.map, coverOut.map, cakePrint.map, ...foils].forEach(t => t?.dispose());
    }
  };
}
