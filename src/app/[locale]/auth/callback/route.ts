import {NextResponse,type NextRequest} from 'next/server';
import {createStoreClient} from '@/lib/supabase/server';
import {recoveryDestination} from '@/lib/password-recovery';
import {getPathname} from '@/i18n/navigation';
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params,code=request.nextUrl.searchParams.get('code');
 const client=await createStoreClient();
 // Pages are named per language (/hesabim, /en/account), so each target is looked up for this one.
 const lang=locale==='en'?'en':'tr',at=(href:'/hesabim'|'/odeme'|'/sifremi-unuttum'|'/sifre-yenile')=>getPathname({locale:lang,href});
 const target=new URL(`${at('/hesabim')}?error=confirmation`,request.url);
 const recovery=request.nextUrl.searchParams.get('next')==='recovery',destination=recoveryDestination(request.nextUrl.searchParams.get('destination'));
 if(recovery){target.pathname=at('/sifremi-unuttum');target.search=`?error=expired&destination=${destination}`;}
 if(code&&client) {
  const {error}=await client.auth.exchangeCodeForSession(code);
  if(!error) target.pathname=at(request.nextUrl.searchParams.get('next')==='checkout'?'/odeme':'/hesabim');
  if(!error) target.search='?verified=1';
  if(!error&&recovery){target.pathname=at('/sifre-yenile');target.search=`?destination=${destination}`;}
 }
 // A relative Location preserves the public host behind Next's proxy/LAN listener.
 const response=new NextResponse(null,{status:303,headers:{Location:target.pathname+target.search}});response.headers.set('Cache-Control','private, no-store');return response;
}
