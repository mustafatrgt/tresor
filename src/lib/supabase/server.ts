import type {Database} from '@/types/database';
import 'server-only';
import {cache} from 'react';
import {cleanPermissions, isSystemRole, legacyPermissions, type Permission} from '@/lib/admin/permissions';
import {createServerClient} from '@supabase/ssr';
import {cookies, headers} from 'next/headers';
import {clientIp, shopHeaders} from './shop-key';
export function configured() {return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);}
export async function createStoreClient() {
 if (!configured()) return null;
 const jar = await cookies();
 return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  // Checkout, coupon checks and analytics only accept calls carrying the server key (see shop-key.ts).
  global: {headers: shopHeaders(clientIp(await headers()))},
  cookies: {getAll: () => jar.getAll(), setAll: values => {try {values.forEach(({name,value,options}) => jar.set(name,value,options));} catch {/* Server Components cannot set cookies; proxy refreshes them. */}}}
 });
}

/** The signed-in staff member's role, whatever their sign-in level. Read once per request. */
const staffIdentity = cache(async () => {
 const client = await createStoreClient();
 if (!client) return null;
 // The sign-in token is checked against the project's public signing key here, without a round trip to Auth;
 // the database checks the same token again on every read and write.
 const {data} = await client.auth.getClaims();
 const claims = data?.claims;
 if (!claims?.sub) return null;
 const user = {id: claims.sub, email: typeof claims.email === 'string' ? claims.email : undefined};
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
 // The token also says whether the authenticator code was given in this sign-in.
 return {client, user, role, roleName, permissions, verified: claims.aal === 'aal2'};
});

export type StaffSession = NonNullable<Awaited<ReturnType<typeof staffSession>>>;
/**
 * The signed-in staff member with their role and permissions, or null for everyone else. Read once per request.
 * Staff count only after the second sign-in step (authenticator code); until then see `staffMfa`.
 * `can` only decides what the panel shows; the database checks the same permission again on every read and write.
 */
export const staffSession = cache(async () => {
 const staff = await staffIdentity();
 if (!staff?.verified) return null;
 const {client, user, role, roleName, permissions} = staff, owner = role === 'owner';
 return {client,user,role,roleName,owner,permissions,can: (permission: Permission) => owner || permissions.includes(permission)};
});

/**
 * A staff member who signed in with their password but not yet with their authenticator app: `verify` when they have
 * one set up (with its factor id), `enroll` when they still have to set one up. Null for everyone else.
 */
export const staffMfa = cache(async () => {
 const staff = await staffIdentity();
 if (!staff || staff.verified) return null;
 const {data} = await staff.client.auth.mfa.listFactors();
 const factor = data?.totp?.[0];
 return factor ? {step: 'verify' as const, factorId: factor.id, email: staff.user.email ?? ''} : {step: 'enroll' as const, factorId: null, email: staff.user.email ?? ''};
});
