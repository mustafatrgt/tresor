'use server';
import {createStoreClient} from '@/lib/supabase/server';
import {revalidatePath} from 'next/cache';
export async function submitReview(_previous:string,form:FormData):Promise<string> {
 const client=await createStoreClient();
 if(!client) return 'error';
 const {data:{user}}=await client.auth.getUser();
 if(!user) return 'error';
 const productId=String(form.get('productId')??''),rating=Number(form.get('rating')),body=String(form.get('body')??'').trim();
 if(!Number.isInteger(rating)||rating<1||rating>5||body.length<10||body.length>2000||!productId||productId.length>150) return 'error';
 const {error}=await client.rpc('store_submit_review',{p_product:productId,p_rating:rating,p_body:body});
 if(error) return error.code==='23505'?'duplicate':'error';
 revalidatePath('/[locale]/urun/[slug]','page');
 revalidatePath('/[locale]/panel/yorumlar','page');
 return 'success';
}
