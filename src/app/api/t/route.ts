import {after, type NextRequest} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';
import {clientIp, shopHeaders} from '@/lib/supabase/shop-key';

/**
 * Receives the storefront's page-view beacons. Nothing is stored here: the database turns the IP
 * address and browser into a daily-rotating anonymous visitor hash and keeps only that (see the
 * `store_private.track` function). The reply is sent before the database is called.
 */
const kinds = new Set(['view', 'cart', 'checkout']);

function deviceOf(agent: string) {
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(agent)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android|BlackBerry|Opera Mini|IEMobile/i.test(agent)) return 'mobile';
  return 'desktop';
}

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return new Response(null, {status: 204});
  let body: unknown;
  try { body = JSON.parse((await request.text()).slice(0, 2000)); } catch { return new Response(null, {status: 400}); }
  if (!body || typeof body !== 'object') return new Response(null, {status: 400});
  const {kind, path, product, referrer, locale} = body as Record<string, unknown>;
  if (typeof kind !== 'string' || !kinds.has(kind) || typeof path !== 'string' || !path.startsWith('/') || path.length > 300) return new Response(null, {status: 400});
  const agent = request.headers.get('user-agent') ?? '';
  const ip = clientIp(request.headers);
  after(async () => {
    // The server key tells the database this visit really came through the shop, so it may trust the IP address.
    const client = createClient<Database>(url, key, {auth: {persistSession: false, autoRefreshToken: false}, global: {headers: shopHeaders(ip)}});
    await client.rpc('store_track', {
      p_kind: kind, p_path: path, p_product: typeof product === 'string' ? product.slice(0, 80) : null,
      p_referrer: typeof referrer === 'string' ? referrer.slice(0, 120) : null, p_device: deviceOf(agent),
      p_locale: locale === 'en' ? 'en' : 'tr', p_ip: ip, p_agent: agent.slice(0, 400)
    });
  });
  return new Response(null, {status: 204});
}
