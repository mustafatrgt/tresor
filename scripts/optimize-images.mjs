import sharp from 'sharp';
import {readdir, stat} from 'node:fs/promises';
import path from 'node:path';
const source = path.resolve('design/assets');
const target = path.resolve('public/images');
let original = 0, optimized = 0;
for (const name of await readdir(source)) {
 if (!name.endsWith('.png')) continue;
 const output = path.join(target, name.replace('.png', '.webp'));
 await sharp(path.join(source, name)).resize({width: 1600, withoutEnlargement: true}).webp({quality: 88, effort: 6}).toFile(output);
 original += (await stat(path.join(source, name))).size; optimized += (await stat(output)).size;
}
console.log(JSON.stringify({originalBytes: original, optimizedBytes: optimized, reductionPercent: Math.round(100 * (1 - optimized / original))}));
