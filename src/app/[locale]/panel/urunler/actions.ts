'use server';
import {getLocale} from 'next-intl/server';
import {revalidatePath, updateTag} from 'next/cache';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {readFlavors} from '@/lib/commerce/product-flavors';
import {adjustPrice, applyDiscount, removeDiscount, type Priced} from '@/lib/commerce/bulk-pricing';
import {bulkOps, MAX_BULK, trashOps, vatRates, type BulkOp} from '@/lib/admin/product-bulk';

/**
 * The product trash. Each action ends on the product list with `done` (what happened) or `error` (why it did not),
 * which the list shows as a notice; they work without JavaScript. The database checks permission and state again.
 */
type Outcome = {done: 'trashed' | 'restored' | 'purged'} | {done: 'bulk'; op: BulkOp; count: string; failed?: string} | {error: 'denied' | 'inSet' | 'pending' | 'failed' | 'invalid'};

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

/** Takes a product out of the trash with the status it had before. */
export async function restoreProduct(form: FormData) {
  const session = await staffSession(), id = String(form.get('id') ?? '');
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, true);
  const {error} = await session.client.rpc('store_product_restore', {p_id: id});
  if (error) return finish(failure(error.code), true);
  refresh();
  return finish({done: 'restored'}, true);
}

type Session = NonNullable<Awaited<ReturnType<typeof staffSession>>>;

/**
 * Deletes a product in the trash for good, then the photos it uploaded (stored under the product's id). Returns the
 * database error code, or null when it is gone.
 */
async function purgeOne(session: Session, id: string): Promise<string | null> {
  // The photos are looked up before the row (and its gallery and flavour list) is gone.
  const {data: row} = await session.client.from('store_products').select('flavors,store_product_media(path)').eq('id', id).maybeSingle();
  const urls = [...(row?.store_product_media ?? []).map(media => media.path), ...readFlavors(row?.flavors).flatMap(flavor => flavor.image ? [flavor.image] : [])];
  const {error} = await session.client.rpc('store_product_purge', {p_id: id});
  if (error) return error.code || 'failed';
  // Only files under this product's folder: shared images (/images/...) are never touched.
  const bucket = session.client.storage.from('product-media'), files = new Set(urls.flatMap(url => {
    const at = url.indexOf('/product-media/'), path = at < 0 ? '' : decodeURIComponent(url.slice(at + 15));
    return path.startsWith(`${id}/`) && !path.includes('..') ? [path] : [];
  }));
  const {data: listed} = await bucket.list(id, {limit: 1000});
  for (const file of listed ?? []) files.add(`${id}/${file.name}`);
  if (files.size) await bucket.remove([...files]);
  return null;
}

/** Deletes a product in the trash for good. */
export async function purgeProduct(form: FormData) {
  const session = await staffSession(), id = String(form.get('id') ?? '');
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, true);
  const code = await purgeOne(session, id);
  if (code) return finish(failure(code), true);
  refresh();
  return finish({done: 'purged'}, true);
}

/**
 * One action for the selection bar: `op` says what to do to the ticked products (`ids`), with its own fields. Products
 * are changed one by one where each needs its own values (prices) or the database checks each (trash); the list then
 * reports how many changed and how many could not. Products in the trash are only restored or deleted from here.
 */
export async function bulkProducts(form: FormData) {
  const session = await staffSession(), op = bulkOps.find(value => value === form.get('op'));
  const inTrash = op !== undefined && (trashOps as readonly string[]).includes(op);
  if (!session?.can('catalog.edit')) return finish({error: 'denied'}, inTrash);
  const ids = [...new Set(form.getAll('ids').map(String))].filter(id => /^[\w-]{1,80}$/.test(id)).slice(0, MAX_BULK);
  if (!op || !ids.length) return finish({error: 'invalid'}, inTrash);
  const field = (name: string) => String(form.get(name) ?? '').trim();
  const number = (name: string) => /^\d{1,9}([.,]\d{1,2})?$/.test(field(name)) ? Number(field(name).replace(',', '.')) : NaN;
  const now = new Date().toISOString(), db = session.client;
  let done = 0, failed = 0, lastCode: string | undefined;
  const count = (error: {code?: string} | null, rows = 1) => { if (error) {failed += rows; lastCode = error.code;} else done += rows; };
  // Several rows at once; `select` tells how many the database really changed (trashed products are left out).
  const updateAll = async (values: Record<string, unknown>) => {
    const {data, error} = await db.from('store_products').update({...values, updated_at: now}).in('id', ids).is('deleted_at', null).select('id');
    if (error) count(error, ids.length); else {done += data.length; failed += ids.length - data.length;}
  };

  if (op === 'status') {
    const status = field('status');
    if (!['active', 'draft', 'archived'].includes(status)) return finish({error: 'invalid'}, false);
    await updateAll({status});
  } else if (op === 'pin' || op === 'unpin') await updateAll({bestseller_pinned: op === 'pin'});
  else if (op === 'vat') {
    const vat = field('vat');
    if (vat && !(vatRates as readonly number[]).includes(Number(vat))) return finish({error: 'invalid'}, false);
    await updateAll({vat_rate: vat ? Number(vat) : null});
  } else if (op === 'kind') {
    const kind = field('kind');
    if (!['standard', 'gift', 'addon'].includes(kind)) return finish({error: 'invalid'}, false);
    await updateAll({kind});
  } else if (op === 'categoryAdd' || op === 'categoryRemove') {
    const category = field('category');
    if (!category) return finish({error: 'invalid'}, false);
    const {data: live} = await db.from('store_products').select('id').in('id', ids).is('deleted_at', null);
    const targets = (live ?? []).map(row => row.id);
    failed += ids.length - targets.length;
    if (targets.length) {
      const {error} = op === 'categoryAdd'
        ? await db.from('store_product_categories').upsert(targets.map(product_id => ({product_id, category_id: category})), {onConflict: 'product_id,category_id', ignoreDuplicates: true})
        : await db.from('store_product_categories').delete().eq('category_id', category).in('product_id', targets);
      count(error, targets.length);
    }
  } else if (op === 'price' || op === 'discount' || op === 'undiscount') {
    const mode = field('mode') === 'amount' ? 'amount' : 'percent', direction = field('direction') === 'down' ? 'down' : 'up';
    const value = number(op === 'price' ? 'value' : 'percent');
    if (op !== 'undiscount' && !(value > 0)) return finish({error: 'invalid'}, false);
    const {data: rows, error} = await db.from('store_products').select('id,price_cents,compare_at_price_cents').in('id', ids).is('deleted_at', null);
    if (error) count(error, ids.length);
    else {
      failed += ids.length - rows.length;
      for (const row of rows) {
        const item: Priced = {price: row.price_cents, compareAt: row.compare_at_price_cents ?? null};
        const next = op === 'price' ? adjustPrice(item, mode, direction, value) : op === 'discount' ? applyDiscount(item, value) : removeDiscount(item);
        if (!next) {failed++; continue;}
        if (next.price === item.price && next.compareAt === item.compareAt) {done++; continue;}
        const {error: rowError} = await db.from('store_products').update({price_cents: next.price, compare_at_price_cents: next.compareAt, updated_at: now}).eq('id', row.id);
        count(rowError);
      }
    }
  } else {
    // Trash, restore and delete for good go through the database functions, which check each product.
    for (const id of ids) {
      if (op === 'purge') { const code = await purgeOne(session, id); count(code ? {code} : null); }
      else { const {error} = await db.rpc(op === 'trash' ? 'store_product_trash' : 'store_product_restore', {p_id: id}); count(error); }
    }
  }

  if (done) refresh();
  if (!done) return finish(failure(lastCode), inTrash);
  return finish({done: 'bulk', op, count: String(done), ...(failed ? {failed: String(failed)} : {})}, inTrash);
}
