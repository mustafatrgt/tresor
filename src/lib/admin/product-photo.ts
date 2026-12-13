import 'server-only';
import sharp from 'sharp';

/**
 * Prepares an uploaded product photo for storage. The stored master is a high-quality JPEG, or a PNG when the photo
 * really uses transparency; Next.js turns it into AVIF or WebP for browsers that accept them and falls back to this file.
 */
export async function encodeProductPhoto(file: File) {
 const image = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 40_000_000, animated: false});
 const metadata = await image.metadata();
 if (!['jpeg', 'png', 'webp', 'avif', 'heif'].includes(metadata.format ?? '')) throw new Error('Unsupported image');
 const resized = image.rotate().resize({width: 2000, height: 2400, fit: 'inside', withoutEnlargement: true});
 const transparent = metadata.hasAlpha === true && !(await resized.clone().stats()).isOpaque;
 const {data, info} = transparent
  ? await resized.png({compressionLevel: 9, adaptiveFiltering: true}).toBuffer({resolveWithObject: true})
  : await resized.flatten({background: '#ffffff'}).jpeg({quality: 88, mozjpeg: true, chromaSubsampling: '4:4:4'}).toBuffer({resolveWithObject: true});
 return {data, width: info.width, height: info.height, extension: transparent ? 'png' : 'jpg', contentType: transparent ? 'image/png' : 'image/jpeg'};
}

/** A flavour photo: cropped square from its centre, small and in WebP, since it only ever shows as a medallion. */
export async function encodeFlavorPhoto(file: File) {
 const image = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 40_000_000, animated: false});
 const metadata = await image.metadata();
 if (!['jpeg', 'png', 'webp', 'avif', 'heif'].includes(metadata.format ?? '')) throw new Error('Unsupported image');
 const data = await image.rotate().resize({width: 640, height: 640, fit: 'cover', position: 'attention'}).flatten({background: '#ffffff'}).webp({quality: 84}).toBuffer();
 return {data, extension: 'webp', contentType: 'image/webp'};
}
