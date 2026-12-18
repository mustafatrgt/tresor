import * as THREE from 'three';

/**
 * Kutuların içindeki tatlılar. Modeller (scripts/build-box-models.mjs) yalnızca ambalajı taşır; porsiyon kapları
 * `sweet: 'cup'`, Votre Palais'in kek kutuları `sweet: 'cake'` ile işaretlidir. Her kabın tabanından şekli okunur ve
 * içine dolgun bir tatlı kurulur: üstünde mağazadaki o kutunun lezzet fotoğrafı (public/images/showcase/flavors),
 * yanlarında kat kat pandispanya ve krema, en üstte fotoğrafın renginde sır. Ölçüler milimetre (kabın çerçevesi).
 */
export async function addSweets(root: THREE.Object3D, tops: readonly string[]) {
  const spots: {object: THREE.Object3D; kind: 'cup' | 'cake'}[] = [];
  root.traverse(o => { const k = o.userData.sweet; if (k === 'cup' || k === 'cake') spots.push({object: o, kind: k}); });
  if (!spots.length || !tops.length) return;
  const loader = new THREE.TextureLoader();
  const photos = await Promise.all(tops.map(url => loader.loadAsync(url).then(photo).catch(() => null)));
  root.updateMatrixWorld(true);
  spots.forEach(({object, kind}, i) => {
    const top = photos[i % photos.length];
    if (!top) return;
    if (kind === 'cake') { object.add(dessert(roundedRect(64, 72, 10), top, {base: 44, height: 56, bevel: 4})); return; }
    const outline = footprint(object);
    if (!outline) return;
    const slice = isTriangle(outline);
    object.add(dessert(inset(outline, slice ? 5 : 6.5), top, {base: 1, height: slice ? 43 : 42, bevel: slice ? 2.5 : 4}));
  });
}

type Photo = {map: THREE.Texture; colour: THREE.Color};

/** Lezzet fotoğrafı: ortası (kutu kenarları dışarıda kalır) tatlının üstüne, ortalama rengi sıra. */
function photo(map: THREE.Texture): Photo {
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const image = map.image as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const g = canvas.getContext('2d', {willReadFrequently: true})!;
  g.drawImage(image, image.width * .25, image.height * .25, image.width * .5, image.height * .5, 0, 0, 8, 8);
  const data = g.getImageData(0, 0, 8, 8).data;
  let r = 0, gg = 0, b = 0;
  for (let i = 0; i < data.length; i += 4) { r += data[i]; gg += data[i + 1]; b += data[i + 2]; }
  const n = data.length / 4;
  return {map, colour: new THREE.Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, THREE.SRGBColorSpace)};
}

/** Kap tabanının dış çizgisi (kabın çerçevesinde, x/z düzleminde), dışbükey zarf olarak. */
function footprint(cup: THREE.Object3D): THREE.Vector2[] | null {
  let base: THREE.Mesh | null = null;
  cup.children[0]?.traverse(o => { if (!base && o instanceof THREE.Mesh) base = o; });
  if (!base) return null;
  const mesh = base as THREE.Mesh;
  const toCup = new THREE.Matrix4().copy(cup.matrixWorld).invert().multiply(mesh.matrixWorld);
  const position = mesh.geometry.getAttribute('position'), v = new THREE.Vector3(), points: THREE.Vector2[] = [];
  for (let i = 0; i < position.count; i++) { v.fromBufferAttribute(position, i).applyMatrix4(toCup); points.push(new THREE.Vector2(v.x, v.z)); }
  return hull(points);
}

function hull(points: THREE.Vector2[]) {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: THREE.Vector2, a: THREE.Vector2, b: THREE.Vector2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: THREE.Vector2[] = [], upper: THREE.Vector2[] = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2)!, lower.at(-1)!, q) <= 1e-6) lower.pop(); lower.push(q); }
  for (const q of p.reverse()) { while (upper.length >= 2 && cross(upper.at(-2)!, upper.at(-1)!, q) <= 1e-6) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Kısa kenarları sayılmayınca üç kenar kalıyorsa dilimdir (Fiesta). */
function isTriangle(outline: THREE.Vector2[]) {
  const edge = (i: number) => outline[i].distanceTo(outline[(i + 1) % outline.length]);
  const longest = Math.max(...outline.map((_, i) => edge(i)));
  return outline.filter((_, i) => edge(i) > longest * .2).length === 3;
}

/** Zarfı merkezine doğru `by` mm içeri çeker. */
function inset(outline: THREE.Vector2[], by: number) {
  const centre = outline.reduce((c, p) => c.add(p), new THREE.Vector2()).divideScalar(outline.length);
  return outline.map(p => { const d = p.clone().sub(centre); const l = d.length(); return centre.clone().add(d.multiplyScalar(Math.max(0, l - by) / l)); });
}

function roundedRect(w: number, d: number, r: number) {
  const points: THREE.Vector2[] = [];
  const corners = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, 1], [-w / 2 + r, -d / 2 + r, 2], [w / 2 - r, -d / 2 + r, 3]] as const;
  for (const [x, y, q] of corners) for (let k = 0; k <= 4; k++) { const a = (q + k / 4) * Math.PI / 2; points.push(new THREE.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r)); }
  return points;
}

/** Yan yüzün katları, üstten alta: sır, krema, pandispanya, lezzet, krema, pandispanya (yuvarlatılmış kenar da sırlı). */
function sideTexture(colour: THREE.Color, height: number, bevel: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 4; canvas.height = 256;
  const g = canvas.getContext('2d')!;
  const glaze = '#' + colour.getHexString(THREE.SRGBColorSpace), filling = '#' + colour.clone().lerp(new THREE.Color('#f6ead6'), .35).getHexString(THREE.SRGBColorSpace);
  const bands: [string, number][] = [[glaze, .2], ['#f6ead6', .12], ['#e6c58f', .2], [filling, .14], ['#f6ead6', .1], ['#e6c58f', .24]];
  let y = 0;
  for (const [c, share] of bands) { g.fillStyle = c; g.fillRect(0, Math.floor(y), 4, Math.ceil(share * 256) + 1); y += share * 256; }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  // ExtrudeGeometry yan yüzlerde v = 1 - z verir (z: -bevel..depth+bevel); doku tabanda 0, tepede 1 olur.
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1, -1 / height); tex.offset.set(0, (1 + bevel) / height);
  return tex;
}

/** Tabanı `outline` olan, `base` yüksekliğinden başlayıp `height` boyunca yükselen, üstü fotoğraflı tatlı. */
function dessert(outline: THREE.Vector2[], top: Photo, {base, height, bevel}: {base: number; height: number; bevel: number}) {
  const ring = inset(outline, bevel);
  // Şekil x/y düzleminde (y = -z verilir), yükseklik z boyunca: -90° yatırılınca x/z düzlemine oturur, yukarı +y.
  const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(ring.map(p => new THREE.Vector2(p.x, -p.y))), {
    depth: height - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 4
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, base + bevel, 0);

  // Üst ve alt yüz (ilk grup): fotoğrafın ortası tatlının üstüne, en uzun kenarı fotoğrafın genişliğine gelecek biçimde.
  const box = new THREE.Box2().setFromPoints(outline), size = box.getSize(new THREE.Vector2());
  const wide = size.x >= size.y, crop = {u: [.2, .8], v: [.18, .82]};
  const caps = geometry.groups[0], position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = caps.start; i < caps.start + caps.count; i++) {
    const a = (position.getX(i) - box.min.x) / size.x, b = (position.getZ(i) - box.min.y) / size.y;
    const [s, t] = wide ? [a, b] : [b, a];
    uv.setXY(i, crop.u[0] + s * (crop.u[1] - crop.u[0]), crop.v[1] - t * (crop.v[1] - crop.v[0]));
  }
  uv.needsUpdate = true;

  const surface = new THREE.MeshPhysicalMaterial({map: top.map, roughness: .42, clearcoat: .55, clearcoatRoughness: .25});
  const sides = new THREE.MeshPhysicalMaterial({map: sideTexture(top.colour, height, bevel), roughness: .6, clearcoat: .3, clearcoatRoughness: .35});
  return new THREE.Mesh(geometry, [surface, sides]);
}
