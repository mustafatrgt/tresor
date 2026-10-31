import {NextResponse,type NextRequest} from 'next/server';
import {createStoreClient} from '@/lib/supabase/server';
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params,code=request.nextUrl.searchParams.get('code');
 const client=await createStoreClient();
 const prefix=locale==='en'?'/en':'';
 const target=new URL(`${prefix}/hesabim?error=confirmation`,request.url);
 if(code&&client) {
  const {error}=await client.auth.exchangeCodeForSession(code);
  if(!error) target.pathname=`${prefix}${request.nextUrl.searchParams.get('next')==='checkout'?'/odeme':'/hesabim'}`;
  if(!error) target.search='?verified=1';
 }
 const response=NextResponse.redirect(target);response.headers.set('Cache-Control','private, no-store');return response;
}
