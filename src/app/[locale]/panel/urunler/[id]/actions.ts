'use server';
import {randomUUID} from 'node:crypto';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {encodeProductPhoto} from '@/lib/admin/product-photo';

export type GalleryState = {ok: boolean; message: string};
const MAX = 5, FILE_LIMIT = 10 * 1024 * 1024, TOTAL_LIMIT = 20 * 1024 * 1024;

/**
 * Saves a product gallery in the order the editor arranged it. `order` lists the photos front to back:
 * `keep:<url>` for a photo already in the gallery, `new:<n>` for the n-th uploaded file. `expected` is the gallery
 * the editor started from; the database refuses the save if someone else changed it meanwhile.
 */
export async function saveGallery(_previous: GalleryState, form: FormData): Promise<GalleryState> {
 const t = await getTranslations('ProductMedia'), session = await staffSession();
 if (!session || !session.can('catalog.edit')) return {ok: false, message: t('denied')};
 const id = String(form.get('id') ?? '');
 if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return {ok: false, message: t('invalid')};
 let expected: string[], order: string[];
 try {
  expected = JSON.parse(String(form.get('expected') ?? '')); order = JSON.parse(String(form.get('order') ?? ''));
  if (![expected, order].every(list => Array.isArray(list) && list.length <= 100 && list.every(item => typeof item === 'string'))) throw new Error();
 } catch {return {ok: false, message: t('invalid')};}
 const files = form.getAll('images').filter((value): value is File => value instanceof File && value.size > 0);
 if (!order.length || order.length > MAX || files.length > MAX || files.some(file => file.size > FILE_LIMIT) || files.reduce((sum, file) => sum + file.size, 0) > TOTAL_LIMIT) return {ok: false, message: t('limits')};
 const kept = order.filter(item => item.startsWith('keep:')).map(item => item.slice(5)), added = order.filter(item => item.startsWith('new:')).map(item => Number(item.slice(4)));
 if (kept.length + added.length !== order.length || new Set(order).size !== order.length || kept.some(url => !expected.includes(url))
  || added.length !== files.length || added.some(n => !Number.isInteger(n) || n < 0 || n >= files.length)) return {ok: false, message: t('invalid')};

 const {data: rows, error: readError} = await session.client.from('store_product_media').select('path,width,height').eq('product_id', id);
 if (readError) return {ok: false, message: t('saveError')};
 const bucket = session.client.storage.from('product-media'), uploaded: string[] = [], made = new Map<number, {path: string; width: number; height: number}>();
 try {
  for (const n of added) {
   const photo = await encodeProductPhoto(files[n]), path = `${id}/${randomUUID()}.${photo.extension}`;
   const {error} = await bucket.upload(path, photo.data, {contentType: photo.contentType, upsert: false});
   if (error) throw error;
   uploaded.push(path);
   made.set(n, {path: bucket.getPublicUrl(path).data.publicUrl, width: photo.width, height: photo.height});
  }
  const media = order.map(item => {
   if (item.startsWith('new:')) return made.get(Number(item.slice(4)))!;
   const row = rows.find(r => r.path === item.slice(5));
   if (!row?.width || !row.height) throw new Error('Unknown photo');
   return {path: row.path, width: row.width, height: row.height};
  });
  const {error} = await session.client.rpc('store_update_product_media', {input: {id, expected, media}});
  if (error) throw error;
 } catch (error) {
  if (uploaded.length) {
   // A network error may arrive after a committed save; only files the gallery does not use are removed.
   const {data: now, error: lookupError} = await session.client.from('store_product_media').select('path').eq('product_id', id);
   if (!lookupError) {const unused = uploaded.filter(path => !now.some(row => row.path === bucket.getPublicUrl(path).data.publicUrl)); if (unused.length) await bucket.remove(unused);}
  }
  const stale = typeof error === 'object' && error && 'code' in error && error.code === '40001';
  return {ok: false, message: t(stale ? 'stale' : 'saveError')};
 }
 updateTag('store-catalog');
 revalidatePath('/', 'layout');
 revalidatePath('/[locale]/urun/[slug]', 'page');
 revalidatePath('/[locale]/panel/urunler/[id]', 'page');
 return {ok: true, message: t('saved')};
}
