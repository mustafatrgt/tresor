/** Public address of a profile photo stored in the `avatars` bucket, or null when there is none. */
export function avatarUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base && /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(path) ? `${base}/storage/v1/object/public/avatars/${path}` : null;
}
/** One or two letters for the placeholder circle: "Ada Yılmaz" -> "AY", otherwise the e-mail's first letter. */
export function initials(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0]?.[0] ?? email[0] ?? 'T';
  return letters.toLocaleUpperCase('tr');
}
