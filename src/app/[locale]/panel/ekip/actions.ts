'use server';
import {getTranslations} from 'next-intl/server';
import {revalidatePath} from 'next/cache';
import {staffSession} from '@/lib/supabase/server';
import {cleanPermissions} from '@/lib/admin/permissions';

export type TeamState = {message: string; ok: boolean};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, roleKey = /^[a-z][a-z0-9_]{1,39}$/;
const refresh = () => revalidatePath('/[locale]/panel', 'layout');

/** The database refuses in English with a code; this picks the sentence the owner reads. */
function reason(error: {code?: string; message?: string}) {
  const text = error.message ?? '';
  if (error.code === '42501') return /Protected/.test(text) ? 'protected' : /Own access/.test(text) ? 'self' : 'denied';
  if (error.code === '23505') return /member/.test(text) ? 'alreadyMember' : 'nameTaken';
  if (error.code === '23503') return 'roleInUse';
  if (error.code === '22023') return /email/i.test(text) ? 'invalidEmail' : 'invalid';
  return 'generic';
}

/** Team management is for owners only; the database enforces the same rule on every call below. */
async function owner() {
  const session = await staffSession(), t = await getTranslations('Team');
  return {session: session?.owner ? session : null, t};
}

export async function inviteMember(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const email = String(form.get('email') ?? '').trim().toLowerCase(), role = String(form.get('role') ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return {message: t('error.invalidEmail'), ok: false};
  if (!roleKey.test(role)) return {message: t('error.generic'), ok: false};
  const {data, error} = await session.client.rpc('store_team_invite', {p_email: email, p_role: role});
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: t(data === 'added' ? 'added' : 'invited', {email}), ok: true};
}

export async function updateMember(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const user = String(form.get('user') ?? ''), role = String(form.get('role') ?? '');
  if (!uuid.test(user) || !roleKey.test(role)) return {message: t('error.generic'), ok: false};
  const {error} = await session.client.rpc('store_team_update', {p_user: user, p_role: role, p_active: form.get('active') === 'on'});
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: t('saved'), ok: true};
}

export async function removeMember(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const user = String(form.get('user') ?? '');
  if (!uuid.test(user)) return {message: t('error.generic'), ok: false};
  const {error} = await session.client.rpc('store_team_remove', {p_user: user});
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: t('removed'), ok: true};
}

export async function revokeInvite(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const {error} = await session.client.rpc('store_team_revoke', {p_email: String(form.get('email') ?? '')});
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: t('revoked'), ok: true};
}

export async function saveRole(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const key = String(form.get('key') ?? ''), name = String(form.get('name') ?? '').trim(), description = String(form.get('description') ?? '').trim();
  if (key && !roleKey.test(key)) return {message: t('error.generic'), ok: false};
  if (!form.has('fixedName') && (name.length < 2 || name.length > 60)) return {message: t('error.invalid'), ok: false};
  const {error} = await session.client.rpc('store_role_save', {
    p_key: key || null, p_name: name, p_description: description.slice(0, 240), p_permissions: cleanPermissions(form.getAll('permission'))
  });
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: t(key ? 'roleSaved' : 'roleCreated'), ok: true};
}

export async function deleteRole(_previous: TeamState, form: FormData): Promise<TeamState> {
  const {session, t} = await owner();
  if (!session) return {message: t('error.denied'), ok: false};
  const key = String(form.get('key') ?? '');
  if (!roleKey.test(key)) return {message: t('error.generic'), ok: false};
  const {error} = await session.client.rpc('store_role_delete', {p_key: key});
  if (error) return {message: t(`error.${reason(error)}`), ok: false};
  refresh();
  return {message: '', ok: true};
}
