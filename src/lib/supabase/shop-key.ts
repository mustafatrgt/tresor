import 'server-only';

/**
 * Headers that prove to the database that a call comes from this server (see store_private.caller), plus the
 * visitor's IP address for per-visitor limits. Without TRESOR_SERVER_KEY nothing is sent and the database runs
 * without the check. The key never reaches the browser: it has no NEXT_PUBLIC_ prefix and this module is server-only.
 */
export function shopHeaders(ip: string): Record<string, string> {
  const key = process.env.TRESOR_SERVER_KEY;
  if (!key) return {};
  const clean = ip.trim().slice(0, 64);
  return clean ? {'x-tresor-server': key, 'x-tresor-client-ip': clean} : {'x-tresor-server': key};
}

/** The visitor's address as Vercel reports it. Vercel overwrites both headers, so a visitor cannot choose them. */
export function clientIp(headers: Headers) {
  return headers.get('x-real-ip') || headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '';
}
