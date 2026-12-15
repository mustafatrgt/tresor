import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {staffSession} from '@/lib/supabase/server';
import {isAdminRole} from '@/lib/admin/permissions';

/**
 * The Kaleido box's print textures for the panel's 3D mockup. They live outside `public/` (unreleased design) and
 * are handed only to owners and admins; next.config's outputFileTracingIncludes ships the folder with this route.
 * The address has no file extension on purpose: the locale proxy skips paths that look like files.
 */
const FILES = {dis: 'kaleido-dis.jpg', ic: 'kaleido-ic.jpg'} as const;

export async function GET(_request: Request, {params}: {params: Promise<{locale: string; side: string}>}) {
  const {side} = await params, session = await staffSession();
  if (!session || !isAdminRole(session.role)) return new Response(null, {status: 403, headers: {'Cache-Control': 'no-store'}});
  if (side !== 'dis' && side !== 'ic') return new Response(null, {status: 404});
  const file = await readFile(path.join(process.cwd(), 'private', 'ambalaj', FILES[side]));
  return new Response(new Uint8Array(file), {headers: {
    'Content-Type': 'image/jpeg',
    // Kept by this browser only (never a shared cache), for a working session.
    'Cache-Control': 'private, max-age=3600',
    'Vary': 'Cookie'
  }});
}
