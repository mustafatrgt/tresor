'use server';
import {getLocale} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {readFlavors} from '@/lib/commerce/product-flavors';

/**
 * The product trash. Each action ends on the product list with `done` (what happened) or `error` (why it did not),
 * which the list shows as a notice; they work without JavaScript. The database checks permission and state again.
 */
type Outcome = {done: 'trashed' | 'restored' | 'purged'} | {done: 'trashedMany'; count: string; failed?: string} | {error: 'denied' | 'inSet' | 'pending' | 'failed'};

async function finish(outcome: Outcome, trash: boolean): Promise<never> {
  const locale = await getLocale(), query: Record<string, string> = {...outcome};
  if (trash) query.status = 'trash';
  return redirect({href: {pathname: '/panel/urunler', query}, locale});
}

function failure(code: string | undefined): Outcome {
  if (code === '42501') return {error: 'denied'};
  if (code === 'TR007') return {error: 'inSet'};
  if (code === '42883' || code === 'PGRST202') return {error: 'pending'};
  return {error: 'failed'};
}

function refresh() {
  updateTag('store-catalog');
  revalidatePath('/', 'layout');
  revalidatePath('/[locale]/panel/urunler', 'page');
}

/** Moves a product to the trash: it leaves the shop at once and can be put back from the trash. */
export async function trashProduct(form: FormData) {
  const session = await staffSession(), id = String(form.get('id') ?? '');
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, false);
  const {error} = await session.client.rpc('store_product_trash', {p_id: id});
  if (error) return finish(failure(error.code), false);
  refresh();
  return finish({done: 'trashed'}, false);
}

/** Moves the products ticked in the list to the trash, one by one; any that fail are counted and reported. */
export async function trashProducts(form: FormData) {
  const session = await staffSession();
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, false);
  const ids = [...new Set(form.getAll('ids').map(String))].filter(id => /^[\w-]{1,80}$/.test(id)).slice(0, 500);
  if (!ids.length) return finish({error: 'failed'}, false);
  let moved = 0, failed = 0, lastCode: string | undefined;
  for (const id of ids) {
    const {error} = await session.client.rpc('store_product_trash', {p_id: id});
    if (error) {failed++; lastCode = error.code;} else moved++;
  }
  if (moved) refresh();
  if (!moved) return finish(failure(lastCode), false);
  return finish({done: 'trashedMany', count: String(moved), ...(failed ? {failed: String(failed)} : {})}, false);
}

/** Takes a product out of the trash with the status it had before. */
export async function restoreProduct(form: FormData) {
  const session = await staffSession(), id = String(form.get('id') ?? '');
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, true);
  const {error} = await session.client.rpc('store_product_restore', {p_id: id});
  if (error) return finish(failure(error.code), true);
  refresh();
  return finish({done: 'restored'}, true);
}

/** Deletes a product in the trash for good, then the photos it uploaded (stored under the product's id). */
export async function purgeProduct(form: FormData) {
  const session = await staffSession(), id = String(form.get('id') ?? '');
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, true);
  // The photos are looked up before the row (and its gallery and flavour list) is gone.
  const {data: row} = await session.client.from('store_products').select('flavors,store_product_media(path)').eq('id', id).maybeSingle();
  const urls = [...(row?.store_product_media ?? []).map(media => media.path), ...readFlavors(row?.flavors).flatMap(flavor => flavor.image ? [flavor.image] : [])];
  const {error} = await session.client.rpc('store_product_purge', {p_id: id});
  if (error) return finish(failure(error.code), true);
  // Only files under this product's folder: shared images (/images/...) are never touched.
  const bucket = session.client.storage.from('product-media'), files = new Set(urls.flatMap(url => {
    const at = url.indexOf('/product-media/'), path = at < 0 ? '' : decodeURIComponent(url.slice(at + 15));
    return path.startsWith(`${id}/`) && !path.includes('..') ? [path] : [];
  }));
  const {data: listed} = await bucket.list(id, {limit: 1000});
  for (const file of listed ?? []) files.add(`${id}/${file.name}`);
  if (files.size) await bucket.remove([...files]);
  refresh();
  return finish({done: 'purged'}, true);
}
