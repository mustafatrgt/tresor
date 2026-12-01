import {NextResponse,type NextRequest} from 'next/server';
import {createStoreClient} from '@/lib/supabase/server';
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params,prefix=locale==='en'?'/en':'',code=request.nextUrl.searchParams.get('code');
 const client=await createStoreClient();
 let location=`${prefix}/sifremi-unuttum?error=expired`;
 if(code&&client){const {error}=await client.auth.exchangeCodeForSession(code);if(!error)location=`${prefix}/sifre-yenile`;}
 return new NextResponse(null,{status:303,headers:{Location:location,'Cache-Control':'private, no-store'}});
}
