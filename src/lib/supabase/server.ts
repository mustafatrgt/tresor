import type {Database} from '@/types/database';
import 'server-only';
import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
export function configured() {return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);}
export async function createStoreClient() {
 if (!configured()) return null;
 const jar = await cookies();
 return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  cookies: {getAll: () => jar.getAll(), setAll: values => {try {values.forEach(({name,value,options}) => jar.set(name,value,options));} catch {/* Server Components cannot set cookies; proxy refreshes them. */}}}
 });
}
export async function staffSession() {
 const client = await createStoreClient();
 if (!client) return null;
 const {data: {user}} = await client.auth.getUser();
 if (!user) return null;
 const {data: staff} = await client.from('store_staff').select('role,active').eq('user_id',user.id).eq('active',true).maybeSingle();
 if (!staff) return null;
 return {client,user,role: staff.role as 'owner'|'admin'|'operator'};
}
