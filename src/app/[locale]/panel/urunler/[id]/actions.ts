'use server';
import {randomUUID} from 'node:crypto';
import {getTranslations} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {encodeFlavorPhoto, encodeProductPhoto} from '@/lib/admin/product-photo';
import {FLAVOR_NAME_LIMIT, FLAVOR_NOTE_LIMIT, MAX_FLAVORS, readAllergens, readFlavors, storedFlavor, type ProductFlavor} from '@/lib/commerce/product-flavors';
import type {Allergen} from '@/lib/commerce/product-facts';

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

export type FlavorState = {ok: boolean; message: string};
const FLAVOR_FILE_LIMIT = 10 * 1024 * 1024, FLAVOR_TOTAL_LIMIT = 40 * 1024 * 1024;
/** The storage path of a photo this product uploaded for a flavour, or null for anything else (e.g. photos shipped with the site). */
const uploadedPath = (url: string, id: string) => {const at = url.indexOf('/product-media/'); const path = at < 0 ? '' : url.slice(at + 15); return path.startsWith(`${id}/flavor-`) ? path : null;};

/**
 * Saves a product's flavours in the order the editor shows them. `items` lists them front to back as
 * `{tr, en, image}`, where image is `keep:<url>` for a photo the flavour list already has, `new:<n>` for the n-th
 * uploaded file, or `none`. `expected` is the list the editor started from; the save is refused if someone else
 * changed it meanwhile. Photos no longer used are removed from storage after the save.
 */
export async function saveFlavors(_previous: FlavorState, form: FormData): Promise<FlavorState> {
 const t = await getTranslations('ProductFlavors'), session = await staffSession();
 if (!session || !session.can('catalog.edit')) return {ok: false, message: t('denied')};
 const id = String(form.get('id') ?? '');
 if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return {ok: false, message: t('invalid')};
 let expected: unknown, items: {tr: string; en: string; noteTr: string; noteEn: string; allergens: Allergen[]; image: string}[];
 try {
  expected = JSON.parse(String(form.get('expected') ?? ''));
  const raw: unknown = JSON.parse(String(form.get('items') ?? ''));
  if (!Array.isArray(raw) || raw.length > MAX_FLAVORS) throw new Error();
  items = raw.map(item => {
   if (!item || typeof item !== 'object') throw new Error();
   const {tr, en, noteTr = '', noteEn = '', allergens = [], image} = item as Record<string, unknown>;
   if (typeof tr !== 'string' || typeof en !== 'string' || typeof noteTr !== 'string' || typeof noteEn !== 'string' || typeof image !== 'string') throw new Error();
   if (!Array.isArray(allergens) || readAllergens(allergens).length !== allergens.length) throw new Error();
   return {tr: tr.trim(), en: en.trim(), noteTr: noteTr.trim(), noteEn: noteEn.trim(), allergens: readAllergens(allergens), image};
  });
 } catch {return {ok: false, message: t('invalid')};}
 if (items.some(item => !item.tr)) return {ok: false, message: t('nameRequired')};
 if (items.some(item => item.tr.length > FLAVOR_NAME_LIMIT || item.en.length > FLAVOR_NAME_LIMIT)) return {ok: false, message: t('nameTooLong', {max: FLAVOR_NAME_LIMIT})};
 if (items.some(item => item.noteTr.length > FLAVOR_NOTE_LIMIT || item.noteEn.length > FLAVOR_NOTE_LIMIT)) return {ok: false, message: t('noteTooLong', {max: FLAVOR_NOTE_LIMIT})};
 const files = form.getAll('images').filter((value): value is File => value instanceof File && value.size > 0);
 if (files.length > MAX_FLAVORS || files.some(file => file.size > FLAVOR_FILE_LIMIT) || files.reduce((sum, file) => sum + file.size, 0) > FLAVOR_TOTAL_LIMIT) return {ok: false, message: t('limits')};

 const {data: row, error: readError} = await session.client.from('store_products').select('flavors').eq('id', id).maybeSingle();
 if (readError || !row) return {ok: false, message: t('saveError')};
 const current = readFlavors(row.flavors);
 if (JSON.stringify(current) !== JSON.stringify(readFlavors(expected))) return {ok: false, message: t('stale')};
 const known = new Set(current.flatMap(flavor => flavor.image ? [flavor.image] : []));
 const added = items.filter(item => item.image.startsWith('new:')).map(item => Number(item.image.slice(4)));
 if (items.some(item => !(item.image === 'none' || item.image.startsWith('new:') || (item.image.startsWith('keep:') && known.has(item.image.slice(5)))))
  || added.length !== files.length || new Set(added).size !== added.length || added.some(n => !Number.isInteger(n) || n < 0 || n >= files.length)) return {ok: false, message: t('invalid')};

 const bucket = session.client.storage.from('product-media'), uploaded: string[] = [], made = new Map<number, string>();
 let flavors: ProductFlavor[];
 try {
  for (const n of added) {
   const photo = await encodeFlavorPhoto(files[n]), path = `${id}/flavor-${randomUUID()}.${photo.extension}`;
   const {error} = await bucket.upload(path, photo.data, {contentType: photo.contentType, upsert: false});
   if (error) throw error;
   uploaded.push(path);
   made.set(n, bucket.getPublicUrl(path).data.publicUrl);
  }
  flavors = items.map(item => ({name: {tr: item.tr, en: item.en}, note: {tr: item.noteTr, en: item.noteEn}, allergens: item.allergens,
   image: item.image === 'none' ? null : item.image.startsWith('new:') ? made.get(Number(item.image.slice(4)))! : item.image.slice(5)}));
  const {data, error} = await session.client.from('store_products').update({flavors: flavors.map(storedFlavor)}).eq('id', id).select('id');
  if (error || !data?.length) throw error ?? new Error('Product unavailable');
 } catch {
  if (uploaded.length) {
   // A network error may arrive after a committed save; only files the stored list does not use are removed.
   const {data: now, error: lookupError} = await session.client.from('store_products').select('flavors').eq('id', id).maybeSingle();
   if (!lookupError) {const stored = new Set(readFlavors(now?.flavors).map(flavor => flavor.image)); const orphans = uploaded.filter(path => !stored.has(bucket.getPublicUrl(path).data.publicUrl)); if (orphans.length) await bucket.remove(orphans);}
  }
  return {ok: false, message: t('saveError')};
 }
 // Photos this product uploaded for flavours that the new list no longer uses.
 const used = new Set(flavors.flatMap(flavor => flavor.image ? [flavor.image] : []));
 const unused = [...known].filter(url => !used.has(url)).flatMap(url => {const path = uploadedPath(url, id); return path ? [path] : [];});
 if (unused.length) await bucket.remove(unused);
 updateTag('store-catalog');
 revalidatePath('/', 'layout');
 revalidatePath('/[locale]/urun/[slug]', 'page');
 revalidatePath('/[locale]/panel/urunler/[id]', 'page');
 return {ok: true, message: t('saved')};
}
