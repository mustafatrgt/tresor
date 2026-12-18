/*
 * Ana sayfadaki "Kutunun hikâyesi" 3D modellerini üretir (public/models/kutular). Paneldeki görüntüleyiciden dışa
 * aktarılan kapalı ve açık GLB'yi tek dosyada birleştirir: kapalı model + "open" canlandırması (0 kapalı, 1 açık),
 * meshopt sıkıştırma ve en çok 2048 px webp dokular.
 *
 *   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
 *   node scripts/build-box-models.mjs dolce-kapali.glb dolce-acik.glb public/models/kutular/dolce.glb lid
 *   node scripts/build-box-models.mjs votre-palais-kapali.glb votre-palais-acik.glb public/models/kutular/votre-palais.glb palais
 */
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup, prune, textureCompress, meshopt, quantize, reorder} from '@gltf-transform/functions';
import {MeshoptEncoder, MeshoptDecoder} from 'meshoptimizer';
import sharp from 'sharp';
const [closedPath, openPath, outPath, kind] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(closedPath), open = await io.read(openPath);
const L = doc.getRoot().listNodes(), O = open.getRoot().listNodes();
const map = i => kind === 'palais' ? (i < 48 ? i : i > 50 ? i - 3 : -1) : i;
const buf = doc.getRoot().listBuffers()[0];
const anim = doc.createAnimation('open');
const acc = (arr, type) => doc.createAccessor().setType(type).setArray(new Float32Array(arr)).setBuffer(buf);
const same = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-4);
const track = (node, path, times, values) => {
  const s = doc.createAnimationSampler().setInput(acc(times, 'SCALAR')).setOutput(acc(values.flat(), path === 'rotation' ? 'VEC4' : 'VEC3')).setInterpolation('LINEAR');
  anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(path).setSampler(s));
};
let n = 0;
L.forEach((node, i) => {
  const j = map(i); if (j < 0) return; const o = O[j];
  if (!same(node.getTranslation(), o.getTranslation())) throw new Error('translation differs at ' + i);
  const a = node.getRotation(), b = o.getRotation();
  if (same(a, b)) return;
  n++;
  // three.js izleri düğüm adıyla bağlar; adsız düğümde bağ kopar.
  node.setName(`hinge-${i}`);
  // Palais: the cover's doors swing after the banner has dropped away; the lid family opens over the whole clip.
  const times = kind === 'palais' ? [0, .3, 1] : [0, 1];
  track(node, 'rotation', times, kind === 'palais' ? [a, a, b] : [a, b]);
});
if (kind === 'palais') {
  const banner = L[50]; banner.setName('banner');
  const t = banner.getTranslation();
  const steps = [0, .1, .2, .3, .4];
  track(banner, 'translation', steps, steps.map(s => { const g = s / .4; return [t[0], t[1] - 60 * g, t[2] - 90 * g * g]; }));
}
console.log('animated nodes', n);
// Tatlıların yerleri (box-story-sweets.ts): porsiyon kapları ve Votre Palais'in kek kutuları, extras ile işaretlenir.
const size = node => { const p = node.getMesh()?.listPrimitives()[0]?.getAttribute('POSITION'); if (!p) return null; const a = p.getMin([]), b = p.getMax([]); return b.map((v, k) => v - a[k]); };
let marked = 0;
for (const node of L) {
  const kids = node.listChildren();
  // Kap: ayırıcının altında duran, tabanı ilk çocuğu olan ve duvarları katlanmış grup.
  if (kind !== 'palais' && kids.length >= 3 && kids[0].getMesh()?.listPrimitives().length >= 2 && node.getTranslation()[1] < -10 && size(kids[0])?.[1] < 1) { node.setExtras({sweet: 'cup'}); marked++; }
  // Kek kutusu: içi açık, PET küpü (üç parça) çocuğu olan kutu.
  const s = size(node);
  if (kind === 'palais' && s && kids.length === 3 && Math.abs(s[0] - 74) < 4 && Math.abs(s[1] - 79) < 4) { node.setExtras({sweet: 'cake'}); marked++; }
}
console.log('sweet spots', marked);
// Dışa aktarıcı, yüzü olmayan kenar grubunu dizinsiz yazmış: tüm yüzleri kenar dokusuyla yeniden çizip baskıyı örtüyor.
let dropped = 0;
for (const mesh of doc.getRoot().listMeshes()) {
  const prims = mesh.listPrimitives();
  for (const p of prims) if (!p.getIndices() && prims.some(q => q !== p && q.getIndices() && q.getAttribute('POSITION') === p.getAttribute('POSITION'))) { mesh.removePrimitive(p); dropped++; }
}
console.log('dropped empty edge groups', dropped);
await doc.transform(
  dedup(), prune({keepLeaves: false}),
  textureCompress({encoder: sharp, targetFormat: 'webp', resize: [2048, 2048], quality: 85}),
  reorder({encoder: MeshoptEncoder}), quantize(), meshopt({encoder: MeshoptEncoder, level: 'medium'})
);
for (const t of doc.getRoot().listTextures()) console.log(' tex', t.getMimeType(), t.getSize(), (t.getImage().byteLength / 1024 | 0) + 'KB');
await io.write(outPath, doc);
