import 'server-only';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';

export type Totals = {visitors: number; views: number; product_viewers: number; cart_visitors: number; carts: number; checkout_visitors: number; orders: number; revenue: number; discounts: number; customers: number};
export type DayRow = {day: string; visitors: number; views: number; product_views: number; carts: number; orders: number; revenue: number};
export type ProductStat = {id: string; kind: string; status: string; name: string; image: string | null; fallback_image: string | null; views: number; viewers: number; carts: number; units: number; revenue: number};
export type Analytics = {
  from: string; to: string; days: number; series: DayRow[]; previous_series: DayRow[]; current: Totals; previous: Totals;
  products: ProductStat[]; bestsellers: ProductStat[];
  referrers: {source: string; visitors: number}[]; devices: {device: string; visitors: number}[]; locales: {locale: string; visitors: number}[];
  pages: {path: string; views: number; visitors: number}[]; heatmap: [number, number, number][];
  statuses: {status: string; orders: number}[]; fulfillment: {method: string; orders: number; revenue: number}[];
  coupons: {code: string; orders: number; discount: number}[];
};

export const periods = [7, 30, 90] as const;
export function readPeriod(query: Record<string, string | string[] | undefined>) {
  const days = Number(query.gun);
  return {days: (periods as readonly number[]).includes(days) ? days : 30, tests: query.test === '1'};
}

/** Statistics for the dashboard; null until the analytics migration is applied. */
export async function loadAnalytics(client: SupabaseClient<Database>, days: number, tests: boolean, locale: string): Promise<Analytics | null> {
  const {data, error} = await client.rpc('store_admin_analytics', {p_days: days, p_tests: tests, p_locale: locale});
  if (error || !data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.series)) return null;
  return data as unknown as Analytics;
}

/** Change against the previous period as a ratio (0.12 = +12 %); null when there is nothing to compare. */
export function change(current: number, previous: number) {
  return previous > 0 ? (current - previous) / previous : null;
}
