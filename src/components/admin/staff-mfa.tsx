'use client';
import Image from 'next/image';
import {useActionState, useState, useTransition} from 'react';
import {useTranslations} from 'next-intl';
import {startMfaEnrollment, verifyMfa, type MfaState} from '@/app/[locale]/panel/mfa-actions';
import {signOut} from '@/app/[locale]/panel/actions';
import {AdminSubmit} from './submit';

const idle: MfaState = {error: ''};

/**
 * The second sign-in step for staff. `enroll`: set up an authenticator app (QR code or key), then confirm with a code.
 * `verify`: enter the current code. The panel stays closed until a code is accepted.
 */
export function StaffMfa({step, email}: {step: 'enroll' | 'verify'; email: string}) {
  const t = useTranslations('AdminMfa');
  const [enrollment, setEnrollment] = useState<{factorId: string; qr: string; secret: string} | null>(null);
  const [startError, setStartError] = useState(''), [starting, start] = useTransition();
  const [state, action] = useActionState(verifyMfa, idle);
  const ready = step === 'verify' || enrollment;
  return <>
    <h1>{t('title')}</h1>
    <p>{step === 'verify' ? t('verifyIntro', {email}) : t('enrollIntro')}</p>
    {step === 'enroll' && !enrollment && <div className="admin-form">
      {startError && <p className="notice" role="alert">{startError}</p>}
      <button type="button" className="button" disabled={starting} onClick={() => start(async () => {
        setStartError('');
        const result = await startMfaEnrollment();
        if ('error' in result) setStartError(result.error); else setEnrollment(result);
      })}>{starting ? t('starting') : t('start')}</button>
    </div>}
    {enrollment && <div className="admin-mfa-setup">
      <p>{t('scan')}</p>
      <Image src={enrollment.qr} alt={t('qrAlt')} width={184} height={184} unoptimized className="admin-mfa-qr"/>
      <p>{t('manual')}</p>
      <code className="admin-mfa-secret">{enrollment.secret}</code>
    </div>}
    {ready && <form action={action} className="admin-form">
      {enrollment && <input type="hidden" name="factorId" value={enrollment.factorId}/>}
      {state.error && <p className="notice" role="alert">{state.error}</p>}
      <label className="field">{t('code')}<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus/></label>
      <AdminSubmit label={t('verify')} pendingLabel={t('verifying')}/>
    </form>}
    <p className="field-hint">{t('lost')}</p>
    <form action={signOut}><button className="text-link">{t('logout')}</button></form>
  </>;
}
