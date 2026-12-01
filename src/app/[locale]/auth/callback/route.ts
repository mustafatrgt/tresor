import {NextResponse,type NextRequest} from 'next/server';
import {createStoreClient} from '@/lib/supabase/server';
import {recoveryDestination} from '@/lib/password-recovery';
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params,code=request.nextUrl.searchParams.get('code');
 const client=await createStoreClient();
 const prefix=locale==='en'?'/en':'';
 const target=new URL(`${prefix}/hesabim?error=confirmation`,request.url);
 const recovery=request.nextUrl.searchParams.get('next')==='recovery',destination=recoveryDestination(request.nextUrl.searchParams.get('destination'));
 if(recovery){target.pathname=`${prefix}/sifremi-unuttum`;target.search=`?error=expired&destination=${destination}`;}
 if(code&&client) {
  const {error}=await client.auth.exchangeCodeForSession(code);
  if(!error) target.pathname=`${prefix}${request.nextUrl.searchParams.get('next')==='checkout'?'/odeme':'/hesabim'}`;
  if(!error) target.search='?verified=1';
  if(!error&&recovery){target.pathname=`${prefix}/sifre-yenile`;target.search=`?destination=${destination}`;}
 }
 // A relative Location preserves the public host behind Next's proxy/LAN listener.
 const response=new NextResponse(null,{status:303,headers:{Location:target.pathname+target.search}});response.headers.set('Cache-Control','private, no-store');return response;
}
