import {NextResponse,type NextRequest} from 'next/server';
import {createStoreClient} from '@/lib/supabase/server';
import {getPathname} from '@/i18n/navigation';
export async function GET(request:NextRequest,{params}:{params:Promise<{locale:string}>}) {
 const {locale}=await params,lang=locale==='en'?'en':'tr',code=request.nextUrl.searchParams.get('code');
 const client=await createStoreClient();
 let location=`${getPathname({locale:lang,href:'/sifremi-unuttum'})}?error=expired`;
 if(code&&client){const {error}=await client.auth.exchangeCodeForSession(code);if(!error)location=getPathname({locale:lang,href:'/sifre-yenile'});}
 return new NextResponse(null,{status:303,headers:{Location:location,'Cache-Control':'private, no-store'}});
}
