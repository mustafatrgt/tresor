'use client';
import {useActionState, useRef, useState} from 'react';
import Image from 'next/image';
import {useTranslations} from 'next-intl';
import {AdminSubmit} from '@/components/admin/submit';
import {changeEmail, changePassword, deleteAddress, removeAvatar, saveAddress, saveAvatar, saveProfile, type AccountState} from '@/app/[locale]/hesabim/actions';

const idle: AccountState = {ok: false, message: ''};
function Status({state}: {state: AccountState}) {
  return state.message ? <p className={state.ok ? 'account-status' : 'account-status account-status-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p> : null;
}

/** Profile photo: picking a file uploads it straight away; the circle shows initials until there is a photo. */
export function AvatarForm({url, initials}: {url: string | null; initials: string}) {
  const t = useTranslations('Account'), input = useRef<HTMLInputElement>(null), form = useRef<HTMLFormElement>(null);
  const [state, upload, uploading] = useActionState(saveAvatar, idle), [removed, remove, removing] = useActionState(removeAvatar, idle);
  const [preview, setPreview] = useState<string | null>(null);
  const shown = (uploading && preview) || url, busy = uploading || removing, last = removed.message && !state.message ? removed : state;
  return <div className="avatar-editor" data-busy={busy || undefined}>
    <span className="avatar-large" aria-hidden="true">{shown ? <Image src={shown} alt="" width={96} height={96} unoptimized={Boolean(preview)}/> : initials}</span>
    <div className="avatar-editor-body">
      <strong>{t('avatarTitle')}</strong>
      <small>{t('avatarHint')}</small>
      <div className="avatar-editor-actions">
        <form ref={form} action={upload}>
          <input ref={input} type="file" name="avatar" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden
            onChange={event => {const file = event.currentTarget.files?.[0]; if (!file) return; setPreview(URL.createObjectURL(file)); form.current?.requestSubmit();}}/>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => input.current?.click()}>{uploading ? t('pending') : url ? t('avatarChange') : t('avatarUpload')}</button>
        </form>
        {url && <form action={remove} onSubmit={() => setPreview(null)}><button className="text-link" disabled={busy}>{removing ? t('pending') : t('avatarRemove')}</button></form>}
      </div>
      <Status state={last}/>
    </div>
  </div>;
}

export type Profile = {fullName: string; phone: string; language: 'tr' | 'en'; marketing: boolean};
export function ProfileForm({profile}: {profile: Profile}) {
  const t = useTranslations('Account'), [state, action] = useActionState(saveProfile, idle);
  return <form action={action} className="account-form">
    <div className="account-form-grid">
      <label className="field">{t('fullName')}<input name="fullName" defaultValue={profile.fullName} maxLength={120} autoComplete="name"/></label>
      <label className="field">{t('phone')}<input name="phone" type="tel" defaultValue={profile.phone} maxLength={24} autoComplete="tel" placeholder="+90 5xx xxx xx xx"/></label>
      <label className="field">{t('language')}<select name="language" defaultValue={profile.language}><option value="tr">Türkçe</option><option value="en">English</option></select></label>
    </div>
    <label className="account-check"><input type="checkbox" name="marketing" defaultChecked={profile.marketing}/><span><strong>{t('marketing')}</strong><small>{t('marketingHint')}</small></span></label>
    <div className="account-form-foot"><AdminSubmit label={t('save')} pendingLabel={t('pending')}/><Status state={state}/></div>
  </form>;
}

export function EmailForm({email}: {email: string}) {
  const t = useTranslations('Account'), [state, action] = useActionState(changeEmail, idle);
  return <form action={action} className="account-form">
    <h3>{t('emailTitle')}</h3>
    <p className="account-hint">{t('emailHint')}</p>
    <label className="field">{t('newEmail')}<input name="email" type="email" required maxLength={254} autoComplete="email" placeholder={email}/></label>
    <div className="account-form-foot"><AdminSubmit label={t('emailChange')} pendingLabel={t('pending')}/><Status state={state}/></div>
  </form>;
}

export function PasswordForm({email}: {email: string}) {
  const t = useTranslations('Account'), [state, action] = useActionState(changePassword, idle);
  return <form action={action} className="account-form" key={state.ok ? state.message : 'password'}>
    <h3>{t('passwordTitle')}</h3>
    <input type="email" name="username" value={email} autoComplete="username" readOnly hidden/>
    <label className="field">{t('currentPassword')}<input name="current" type="password" required autoComplete="current-password"/></label>
    <div className="account-form-grid">
      <label className="field">{t('newPassword')}<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/></label>
      <label className="field">{t('repeatPassword')}<input name="repeat" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/></label>
    </div>
    <p className="account-hint">{t('passwordHint')}</p>
    <div className="account-form-foot"><AdminSubmit label={t('passwordChange')} pendingLabel={t('pending')}/><Status state={state}/></div>
  </form>;
}

export type SavedAddress = {id: string; label: string; recipient: string; phone: string; street: string; city: string; district: string; neighborhood: string | null; building_no: string | null; floor: string | null; apartment_no: string | null};
export function AddressCard({address}: {address: SavedAddress}) {
  const t = useTranslations('Account'), c = useTranslations('Checkout');
  const [saved, save] = useActionState(saveAddress, idle), [removed, remove, removing] = useActionState(deleteAddress, idle);
  const [editing, setEditing] = useState(false), [asking, setAsking] = useState(false);
  const area = [address.neighborhood, address.district, address.city].filter(Boolean).join(', ');
  if (removed.ok) return null;
  return <article className="account-address" data-busy={removing ? '' : undefined}>
    <header><span className="account-address-label">{address.label}</span><div className="account-address-actions">
      <button type="button" className="text-link" onClick={() => {setEditing(!editing); setAsking(false);}} aria-expanded={editing}>{editing ? t('cancel') : t('edit')}</button>
      {!editing && (asking
        ? <form action={remove} className="account-confirm"><input type="hidden" name="id" value={address.id}/><span>{t('deleteConfirm')}</span><button className="text-link account-danger" disabled={removing}>{t('delete')}</button><button type="button" className="text-link" onClick={() => setAsking(false)}>{t('cancel')}</button></form>
        : <button type="button" className="text-link" onClick={() => setAsking(true)}>{t('delete')}</button>)}
    </div></header>
    {editing
      ? <form action={save} className="account-form">
          <input type="hidden" name="id" value={address.id}/>
          <div className="account-form-grid">
            <label className="field">{t('addressLabel')}<input name="label" defaultValue={address.label} maxLength={60}/></label>
            <label className="field">{c('name')}<input name="recipient" defaultValue={address.recipient} required maxLength={100} autoComplete="name"/></label>
            <label className="field">{c('phone')}<input name="phone" type="tel" defaultValue={address.phone} required maxLength={24} autoComplete="tel"/></label>
          </div>
          <label className="field">{c('street')}<input name="street" defaultValue={address.street} required minLength={2} maxLength={400} autoComplete="address-line1"/></label>
          <div className="account-form-grid account-form-grid-3">
            <label className="field">{c('buildingNo')}<input name="buildingNo" defaultValue={address.building_no ?? ''} maxLength={32}/></label>
            <label className="field">{c('floor')}<input name="floor" defaultValue={address.floor ?? ''} maxLength={16}/></label>
            <label className="field">{c('apartmentNo')}<input name="apartmentNo" defaultValue={address.apartment_no ?? ''} maxLength={16}/></label>
          </div>
          <p className="account-hint">{t('areaFixed', {area})}</p>
          <div className="account-form-foot"><AdminSubmit label={t('save')} pendingLabel={t('pending')}/><Status state={saved}/></div>
        </form>
      : <>
          <strong>{address.recipient}</strong>
          <p>{address.street}{address.building_no && <>, {c('buildingNo')} {address.building_no}</>}{address.floor && <>, {c('floor')} {address.floor}</>}{address.apartment_no && <>, {c('apartmentNo')} {address.apartment_no}</>}<br/>{area}<br/>{address.phone}</p>
          {saved.ok && <Status state={saved}/>}
        </>}
    <Status state={removed}/>
  </article>;
}
