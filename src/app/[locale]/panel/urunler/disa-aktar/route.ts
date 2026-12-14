import {type NextRequest} from 'next/server';
import {getTranslations} from 'next-intl/server';
import {staffSession} from '@/lib/supabase/server';
import {MAX_BULK} from '@/lib/admin/product-bulk';

/**
 * The ticked products as a spreadsheet file (CSV), for a price list or a check. Turkish uses ";" between columns and
 * a decimal comma, as Excel expects on Turkish systems; a byte-order mark keeps the Turkish letters intact.
 */
export async function GET(request: NextRequest, {params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params, session = await staffSession();
  if (!session) return new Response(null, {status: 403});
  const ids = [...new Set(request.nextUrl.searchParams.getAll('ids'))].filter(id => /^[\w-]{1,80}$/.test(id)).slice(0, MAX_BULK);
  if (!ids.length) return new Response(null, {status: 400});
  const [t, a] = await Promise.all([getTranslations({locale, namespace: 'ProductBulk'}), getTranslations({locale, namespace: 'Admin'})]);
  const [products, categories] = await Promise.all([
    session.client.from('store_products').select('*,store_product_translations(locale,name),store_product_categories(category_id)').in('id', ids),
    session.client.from('store_categories').select('id,name')
  ]);
  if (products.error || categories.error) return new Response(null, {status: 500});

  const turkish = locale !== 'en', separator = turkish ? ';' : ',';
  const categoryName = new Map(categories.data.map(row => {const names = row.name as Record<string, string>; return [row.id, names[locale] ?? names.tr ?? row.id];}));
  const amount = (cents: number | null | undefined) => cents == null ? '' : (cents / 100).toFixed(2).replace('.', turkish ? ',' : '.');
  const cell = (value: string) => /[";,\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const date = new Intl.DateTimeFormat(locale, {dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul'});
  const known = (value: string, list: readonly string[]) => list.includes(value) ? a(value as 'active') : value;
  const order = new Map(ids.map((id, index) => [id, index]));

  const head = ['sku', 'name', 'nameEn', 'status', 'kind', 'price', 'compareAt', 'vat', 'categories', 'pinned', 'trash', 'updated'] as const;
  const rows = [...products.data].sort((x, y) => (order.get(x.id) ?? 0) - (order.get(y.id) ?? 0)).map(product => {
    const name = (code: string) => product.store_product_translations.find(row => row.locale === code)?.name ?? '';
    return [
      product.sku, name('tr'), name('en'),
      known(product.status, ['active', 'draft', 'archived']), known(product.kind, ['standard', 'gift', 'addon']),
      amount(product.price_cents), amount(product.compare_at_price_cents ?? null), product.vat_rate == null ? '' : String(product.vat_rate),
      product.store_product_categories.map(row => categoryName.get(row.category_id) ?? row.category_id).join(', '),
      product.bestseller_pinned ? t('csv.yes') : t('csv.no'), product.deleted_at ? t('csv.yes') : t('csv.no'),
      date.format(new Date(product.updated_at))
    ];
  });
  const text = [head.map(key => t(`csv.${key}`)), ...rows].map(row => row.map(value => cell(String(value))).join(separator)).join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${text}\r\n`, {headers: {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${t('csv.file')}-${stamp}.csv"`,
    'Cache-Control': 'no-store'
  }});
}
