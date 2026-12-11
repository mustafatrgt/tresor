'use client';
import {useActionState, useId, useState} from 'react';
import {useTranslations} from 'next-intl';
import {deleteRole, inviteMember, removeMember, revokeInvite, saveRole, updateMember, type TeamState} from '@/app/[locale]/panel/ekip/actions';
import {isSystemRole, permissionGroups, permissionKeys, permissionSlug, type Permission} from '@/lib/admin/permissions';
import {AdminIcon} from './admin-nav';
import {AdminSubmit} from './submit';

export type Role = {key: string; name: string; description: string; permissions: Permission[]; system: boolean};
export type Member = {user_id: string; email: string; role: string; active: boolean; protected: boolean; self: boolean; last_sign_in_at: string | null};
export type Invite = {email: string; role: string; protected: boolean; expired?: boolean};
const idle: TeamState = {message: '', ok: false};

/** Built-in roles are named by the interface language; custom roles keep the name their owner typed. */
function useRoleName() {
  const s = useTranslations('AdminShell');
  return (role: {key: string; name: string} | undefined, fallback: string) => !role ? fallback : isSystemRole(role.key) ? s(`roles.${role.key}`) : role.name;
}

function Status({state}: {state: TeamState}) {
  return state.message ? <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p> : null;
}

function RoleSelect({roles, value, label, onChange, disabled}: {roles: Role[]; value: string; label: string; onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void; disabled?: boolean}) {
  const name = useRoleName();
  return <select name="role" defaultValue={value} aria-label={label} onChange={onChange} disabled={disabled} className="team-select">
    {roles.map(role => <option key={role.key} value={role.key}>{name(role, role.key)}</option>)}
  </select>;
}

export function InviteForm({roles}: {roles: Role[]}) {
  const t = useTranslations('Team'), [state, action] = useActionState(inviteMember, idle);
  return <form action={action} className="team-invite">
    <label className="admin-field"><span>{t('email')}</span><input name="email" type="email" required maxLength={254} autoComplete="off" spellCheck={false} placeholder={t('emailPlaceholder')}/></label>
    <label className="admin-field"><span>{t('role')}</span><RoleSelect roles={roles} value="operator" label={t('role')}/></label>
    <AdminSubmit label={t('add')} pendingLabel={t('adding')}/>
    <Status state={state}/>
  </form>;
}

export function MemberRow({member, roles, date, index}: {member: Member; roles: Role[]; date: string | null; index: number}) {
  const t = useTranslations('Team'), name = useRoleName();
  const [state, action, pending] = useActionState(updateMember, idle), [gone, remove, removing] = useActionState(removeMember, idle);
  const [asking, setAsking] = useState(false);
  const locked = member.protected || member.self, role = roles.find(r => r.key === member.role);
  const submit = (event: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => event.currentTarget.form?.requestSubmit();
  return <li className="team-member" data-inactive={member.active ? undefined : ''} data-busy={pending || removing ? '' : undefined} style={{'--i': index} as React.CSSProperties}>
    <span className="team-avatar" data-owner={member.role === 'owner' ? '' : undefined} aria-hidden="true">{(member.email[0] ?? '?').toUpperCase()}</span>
    <div className="team-who">
      <strong>{member.email}</strong>
      <p>
        {member.self && <span className="team-chip">{t('you')}</span>}
        {member.protected && <span className="team-chip team-chip-gold"><AdminIcon name="lock"/>{t('founder')}</span>}
        {!member.active && <span className="team-chip team-chip-muted">{t('paused')}</span>}
        <small>{date ? t('lastSeen', {date}) : t('neverSeen')}</small>
      </p>
    </div>
    {locked
      ? <p className="team-fixed" title={member.protected ? t('founderHint') : t('selfHint')}><span className="team-role">{name(role, member.role)}</span><small>{member.protected ? t('founderHint') : t('selfHint')}</small></p>
      : <>
        <form action={action} className="team-controls">
          <input type="hidden" name="user" value={member.user_id}/>
          <RoleSelect roles={roles} value={member.role} label={t('roleOf', {email: member.email})} onChange={submit} disabled={pending}/>
          <label className="admin-switch" title={t('access')}><input type="checkbox" name="active" defaultChecked={member.active} aria-label={t('accessOf', {email: member.email})} onChange={submit}/><span aria-hidden="true"/></label>
        </form>
        {asking
          ? <form action={remove} className="team-confirm">
            <input type="hidden" name="user" value={member.user_id}/>
            <span>{t('removeConfirm', {email: member.email})}</span>
            <button className="admin-ghost-button team-danger" disabled={removing}>{t('confirmRemove')}</button>
            <button type="button" className="admin-ghost-button" onClick={() => setAsking(false)}>{t('cancel')}</button>
          </form>
          : <button type="button" className="team-icon-button" aria-label={`${t('remove')}: ${member.email}`} title={t('remove')} onClick={() => setAsking(true)}><AdminIcon name="trash"/></button>}
      </>}
    <div className="team-status" aria-live="polite"><Status state={state.message ? state : gone}/></div>
  </li>;
}

export function InviteRow({invite, roles, index}: {invite: Invite; roles: Role[]; index: number}) {
  const t = useTranslations('Team'), name = useRoleName(), [state, action, pending] = useActionState(revokeInvite, idle);
  return <li className="team-member team-member-pending" data-busy={pending ? '' : undefined} style={{'--i': index} as React.CSSProperties}>
    <span className="team-avatar team-avatar-pending" aria-hidden="true"><AdminIcon name="clock"/></span>
    <div className="team-who">
      <strong>{invite.email}</strong>
      <p>{invite.protected && <span className="team-chip team-chip-gold"><AdminIcon name="lock"/>{t('founder')}</span>}<small>{invite.expired ? t('expired') : t('pending')}</small></p>
    </div>
    <p className="team-fixed"><span className="team-role">{name(roles.find(r => r.key === invite.role), invite.role)}</span></p>
    {!invite.protected && <form action={action}><input type="hidden" name="email" value={invite.email}/>
      <button className="team-icon-button" aria-label={t('revokeOf', {email: invite.email})} title={t('revoke')} disabled={pending}><AdminIcon name="trash"/></button></form>}
    <div className="team-status" aria-live="polite"><Status state={state.ok ? idle : state}/></div>
  </li>;
}

/** Permission switches. Turning one on brings the permission it depends on; turning one off drops what depended on it. */
function PermissionSwitches({value, onChange, disabled}: {value: Permission[]; onChange: (next: Permission[]) => void; disabled?: boolean}) {
  const t = useTranslations('Team');
  const needs = new Map(permissionGroups.flatMap(g => g.items).filter(i => i.needs).map(i => [i.key, i.needs!]));
  const toggle = (key: Permission, on: boolean) => {
    const next = new Set(value);
    if (on) for (let k: Permission | undefined = key; k; k = needs.get(k)) next.add(k);
    else {
      next.delete(key);
      for (let changed = true; changed;) { changed = false; for (const [k, parent] of needs) if (next.has(k) && !next.has(parent)) { next.delete(k); changed = true; } }
    }
    onChange(permissionKeys.filter(k => next.has(k)));
  };
  return <div className="team-perms">{permissionGroups.map(group => <fieldset key={group.key}>
    <legend>{t(`group.${group.key}`)}</legend>
    {group.items.map(item => {
      const slug = permissionSlug(item.key), on = value.includes(item.key);
      return <label key={item.key} className="team-perm" data-on={on ? '' : undefined}>
        <span className="admin-switch"><input type="checkbox" name="permission" value={item.key} checked={on} disabled={disabled} onChange={event => toggle(item.key, event.target.checked)}/><span aria-hidden="true"/></span>
        <span><strong>{t(`perm.${slug}.title`)}</strong><small>{t(`perm.${slug}.hint`)}{item.needs && <> {t('needsNote', {needs: t(`perm.${permissionSlug(item.needs)}.title`)})}</>}</small></span>
      </label>;
    })}
  </fieldset>)}</div>;
}

/** Filled segments show at a glance how much of the catalogue a role covers. */
function Meter({count}: {count: number}) {
  return <span className="team-meter" aria-hidden="true">{permissionKeys.map((key, i) => <i key={key} data-on={i < count ? '' : undefined} style={{'--i': i} as React.CSSProperties}/>)}</span>;
}

export function RoleCard({role, members, index}: {role: Role; members: number; index: number}) {
  const t = useTranslations('Team'), s = useTranslations('AdminShell');
  const [state, action] = useActionState(saveRole, idle), [removed, remove, removing] = useActionState(deleteRole, idle);
  const [value, setValue] = useState(role.permissions), [asking, setAsking] = useState(false);
  const owner = role.key === 'owner', builtIn = isSystemRole(role.key);
  const title = builtIn ? s(`roles.${role.key}`) : role.name, count = owner ? permissionKeys.length : value.length;
  return <article className="team-role-card" data-owner={owner ? '' : undefined} style={{'--i': index} as React.CSSProperties}>
    <header>
      <div><h3>{title}</h3><p>{t(builtIn ? 'builtIn' : 'custom')} · {t('memberCount', {count: members})}</p></div>
      <p className="team-role-count"><Meter count={count}/><span>{owner ? t('allPermissions') : t('permissionCount', {count, total: permissionKeys.length})}</span></p>
    </header>
    {role.description && !builtIn && <p className="team-role-text">{role.description}</p>}
    {owner ? <p className="team-role-text"><AdminIcon name="lock"/>{t('ownerLocked')}</p>
      : <details>
        <summary>{t('editRole')}<AdminIcon name="chevron"/></summary>
        <form action={action} className="team-role-form">
          <input type="hidden" name="key" value={role.key}/>
          {builtIn ? <input type="hidden" name="fixedName" value="1"/> : <div className="admin-form-grid">
            <label className="admin-field"><span>{t('roleName')}</span><input name="name" required minLength={2} maxLength={60} defaultValue={role.name}/></label>
            <label className="admin-field"><span>{t('roleDescription')}</span><input name="description" maxLength={240} defaultValue={role.description}/></label>
          </div>}
          <PermissionSwitches value={value} onChange={setValue}/>
          <div className="admin-form-foot"><AdminSubmit label={t('saveRole')} pendingLabel={t('saving')}/><Status state={state}/></div>
        </form>
        {!builtIn && <div className="team-role-delete">{asking
          ? <form action={remove} className="team-confirm"><input type="hidden" name="key" value={role.key}/>
            <span>{t('deleteRoleConfirm', {name: role.name})}</span>
            <button className="admin-ghost-button team-danger" disabled={removing}>{t('confirmDelete')}</button>
            <button type="button" className="admin-ghost-button" onClick={() => setAsking(false)}>{t('cancel')}</button>
          </form>
          : <button type="button" className="text-link team-danger-link" onClick={() => setAsking(true)}>{t('deleteRole')}</button>}
          <Status state={removed.ok ? idle : removed}/>
        </div>}
      </details>}
  </article>;
}

export function NewRoleCard() {
  const t = useTranslations('Team'), [value, setValue] = useState<Permission[]>([]), id = useId();
  // The switches are controlled, so a successful create clears them here; the text fields reset with the form.
  const [state, action] = useActionState(async (previous: TeamState, form: FormData) => {
    const result = await saveRole(previous, form);
    if (result.ok) setValue([]);
    return result;
  }, idle);
  return <article className="team-role-card team-role-new">
    <header><div><h3 id={id}>{t('newRole')}</h3><p>{t('newRoleIntro')}</p></div></header>
    <form action={action} className="team-role-form" aria-labelledby={id}>
      <div className="admin-form-grid">
        <label className="admin-field"><span>{t('roleName')}</span><input name="name" required minLength={2} maxLength={60} placeholder={t('roleNamePlaceholder')}/></label>
        <label className="admin-field"><span>{t('roleDescription')}</span><input name="description" maxLength={240} placeholder={t('roleDescriptionPlaceholder')}/></label>
      </div>
      <PermissionSwitches value={value} onChange={setValue}/>
      <div className="admin-form-foot"><AdminSubmit label={t('createRole')} pendingLabel={t('saving')}/><Status state={state}/></div>
    </form>
  </article>;
}
