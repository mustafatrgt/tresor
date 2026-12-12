'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {AdminSubmit} from '@/components/admin/submit';
import {requestPasswordReset} from '@/app/[locale]/sifremi-unuttum/actions';
import {saveRecoveredPassword} from '@/app/[locale]/sifre-yenile/actions';
export function PasswordRecoveryForm({reset=false,destination}:{reset?:boolean;destination:string}) {
 const t=useTranslations('PasswordRecovery');
 const [state,action]=useActionState(reset?saveRecoveredPassword:requestPasswordReset,{message:'',ok:false});
 return <form action={action} className="auth-form recovery-form">
  <input type="hidden" name="destination" value={destination}/>
  {state.message&&<p className={state.ok?'auth-notice':'auth-notice auth-notice-error'} role={state.ok?'status':'alert'}>{state.message}</p>}
  {(!state.ok||reset)&&<>{reset?<><label className="field">{t('newPassword')}<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label><label className="field">{t('confirmation')}<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label><p className="field-hint">{t('passwordHint')}</p></>:<label className="field">{t('email')}<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>}<AdminSubmit label={t(reset?'save':'send')} pendingLabel={t('pending')}/></>}
 </form>;
}
