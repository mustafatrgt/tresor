/** Cookie that lets staff see the shop while it is in maintenance. It only reveals public pages: the database refuses orders either way. */
export const PREVIEW_COOKIE = 'tresor-preview';
/** Pages that stay open during maintenance, so staff and customers can still sign in and reset passwords. */
const open = /^\/(?:(?:en|tr)\/)?(?:panel|hesabim|account|auth|sifremi-unuttum|forgot-password|sifre-yenile|reset-password|bakim|maintenance)(?:\/|$)/;
export const maintenanceExempt = (pathname: string) => open.test(pathname);

let cached: {on: boolean; at: number} | null = null;
/** Whether the shop is in maintenance, read through Supabase's REST API and kept for 15 seconds. Fails open. */
export async function maintenanceOn() {
 if (cached && Date.now() - cached.at < 15000) return cached.on;
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 let on = false;
 if (url && key) {
  try {
   const response = await fetch(`${url}/rest/v1/store_settings?select=maintenance&id=eq.true`, {headers: {apikey: key, Authorization: `Bearer ${key}`}, cache: 'no-store', signal: AbortSignal.timeout(2000)});
   if (response.ok) {const rows = await response.json() as {maintenance?: boolean}[]; on = rows[0]?.maintenance === true;}
  } catch {/* Unreachable settings never close the shop. */}
 }
 cached = {on, at: Date.now()};
 return on;
}
