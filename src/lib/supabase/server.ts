import type {Database} from '@/types/database';
import 'server-only';
import {cache} from 'react';
import {cleanPermissions, isSystemRole, legacyPermissions, type Permission} from '@/lib/admin/permissions';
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
export type StaffSession = NonNullable<Awaited<ReturnType<typeof staffSession>>>;
/**
 * The signed-in staff member with their role and permissions, or null for everyone else. Read once per request.
 * `can` only decides what the panel shows; the database checks the same permission again on every read and write.
 */
export const staffSession = cache(async () => {
 const client = await createStoreClient();
 if (!client) return null;
 const {data: {user}} = await client.auth.getUser();
 if (!user) return null;
 const access = await client.rpc('store_my_access');
 let role: string, roleName: string | null = null, permissions: Permission[];
 if (!access.error) {
  const row = access.data as {role?: string; name?: string; permissions?: unknown} | null;
  if (!row?.role) return null;
  role = row.role; roleName = row.name ?? null; permissions = cleanPermissions(row.permissions);
 } else {
  // The roles migration has not reached this database yet: fall back to the three original roles.
  const {data: staff} = await client.from('store_staff').select('role,active').eq('user_id',user.id).eq('active',true).maybeSingle();
  if (!staff || !isSystemRole(staff.role)) return null;
  role = staff.role; permissions = legacyPermissions[staff.role];
 }
 const owner = role === 'owner';
 return {client,user,role,roleName,owner,permissions,can: (permission: Permission) => owner || permissions.includes(permission)};
});
