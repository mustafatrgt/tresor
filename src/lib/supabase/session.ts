import type {Database} from '@/types/database';
import {createServerClient} from '@supabase/ssr';
import {type NextRequest, type NextResponse} from 'next/server';
export async function refreshStoreSession(request: NextRequest, response: NextResponse) {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if (!url || !key) return response;
 // Public static catalogue pages do not need an Auth round trip.
 if (!/\/(panel|hesabim|account|odeme|checkout|auth|sifremi-unuttum|forgot-password|sifre-yenile|reset-password)(\/|$)/.test(request.nextUrl.pathname)) return response;
 const client=createServerClient<Database>(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll:values=>values.forEach(({name,value,options})=>{request.cookies.set(name,value);response.cookies.set(name,value,options);})}});
 await client.auth.getClaims();
 response.headers.set('Cache-Control','private, no-store');
 return response;
}
