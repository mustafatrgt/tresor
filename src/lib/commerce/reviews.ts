import 'server-only';
import {cache} from 'react';
import {createStoreClient} from '@/lib/supabase/server';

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

/** A product's approved reviews and what this visitor may do; loaded once per request (the price line and the reviews section share it). */
export const productReviews = cache(async (productId: string): Promise<{data: ReviewSummary | null; signedIn: boolean}> => {
  const client = await createStoreClient();
  if (!client) return {data: null, signedIn: false};
  const [result, claims] = await Promise.all([client.rpc('store_product_reviews', {p_product: productId}), client.auth.getClaims()]);
  return {data: result.error ? null : result.data as ReviewSummary | null, signedIn: Boolean(claims.data?.claims?.sub)};
});
