'use server';
import {createStoreClient} from '@/lib/supabase/server';
import {revalidatePath, updateTag} from 'next/cache';

/** What the visitor may do in the reviews section: write one, wait for approval, or sign in / buy first. */
export type ReviewAccess = {signedIn: boolean; eligible: boolean; reviewed: boolean; pending: boolean};

/** Asked by the product page in the browser, so the page itself can be built once and served to everyone. */
export async function reviewAccess(productId: string): Promise<ReviewAccess | null> {
 if (typeof productId !== 'string' || !productId || productId.length > 150) return null;
 const client = await createStoreClient();
 if (!client) return null;
 const [result, claims] = await Promise.all([client.rpc('store_product_reviews', {p_product: productId}), client.auth.getClaims()]);
 if (result.error || !result.data) return null;
 const data = result.data as {eligible?: boolean; reviewed?: boolean; pending?: boolean};
 return {signedIn: Boolean(claims.data?.claims?.sub), eligible: data.eligible === true, reviewed: data.reviewed === true, pending: data.pending === true};
}

export async function submitReview(_previous:string,form:FormData):Promise<string> {
 const client=await createStoreClient();
 if(!client) return 'error';
 const {data:{user}}=await client.auth.getUser();
 if(!user) return 'error';
 const productId=String(form.get('productId')??''),rating=Number(form.get('rating')),body=String(form.get('body')??'').trim();
 if(!Number.isInteger(rating)||rating<1||rating>5||body.length<10||body.length>2000||!productId||productId.length>150) return 'error';
 const {error}=await client.rpc('store_submit_review',{p_product:productId,p_rating:rating,p_body:body});
 if(error) return error.code==='23505'?'duplicate':'error';
 updateTag('store-reviews');
 revalidatePath('/[locale]/urun/[slug]','page');
 revalidatePath('/[locale]/panel/yorumlar','page');
 return 'success';
}
