import 'server-only';
import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import type {Database} from '@/types/database';

export type Review = {id: string; rating: number; body: string; createdAt: string; author?: string | null};
export type ReviewSummary = {
  count: number; average: number | null;
  /** Approved reviews per star; missing until the review moderation migration is applied. */
  distribution?: Record<'1' | '2' | '3' | '4' | '5', number> | null;
  eligible: boolean; reviewed: boolean;
  /** The visitor's own review is waiting for approval. */
  pending?: boolean;
  reviews: Review[];
};

/**
 * A product's approved reviews and score, the same for every visitor; loaded once per render (the price line and the
 * reviews section share it). Read without the visitor's cookies, like the catalogue, so product pages stay static:
 * a cookie read while a page is built statically fails the whole page. What this visitor may do is asked by the page
 * itself afterwards (reviewAccess in review-actions.ts).
 */
export const productReviews = cache(async (productId: string): Promise<ReviewSummary | null> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const client = createClient<Database>(url, key, {auth: {persistSession: false, autoRefreshToken: false}, global: {fetch: (input, init) => fetch(input, {...init, next: {revalidate: 60, tags: ['store-reviews']}})}});
  const {data, error} = await client.rpc('store_product_reviews', {p_product: productId});
  return error ? null : data as ReviewSummary | null;
});
