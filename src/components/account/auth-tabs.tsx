'use client';
import {useId, useState, type ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

/** Giriş / kayıt sekmeleri. Formlar sunucu bileşeninde kurulur; burada yalnızca hangisinin görüneceği seçilir. */
export function AuthTabs({initial, login, register}: {initial: 'login' | 'register'; login: ReactNode; register: ReactNode}) {
  const t = useTranslations('Account'), id = useId(), [tab, setTab] = useState(initial);
  const tabs = [['login', t('login')], ['register', t('register')]] as const;
  return <div className="auth-tabs">
    <div className="auth-tablist" role="tablist" aria-label={t('authTabs')} onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const next = tab === 'login' ? 'register' : 'login'; setTab(next);
      document.getElementById(`${id}-${next}-tab`)?.focus();
    }}>
      {tabs.map(([key, label]) => <button key={key} type="button" role="tab" id={`${id}-${key}-tab`} aria-controls={`${id}-${key}`} aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>)}
    </div>
    <div role="tabpanel" id={`${id}-login`} aria-labelledby={`${id}-login-tab`} hidden={tab !== 'login'}>{login}</div>
    <div role="tabpanel" id={`${id}-register`} aria-labelledby={`${id}-register-tab`} hidden={tab !== 'register'}>{register}</div>
  </div>;
}

/** Parola alanı: göz düğmesiyle yazılanı gösterir / gizler. */
export function PasswordField({label, name, autoComplete, minLength, maxLength, hint}: {label: string; name: string; autoComplete: string; minLength?: number; maxLength?: number; hint?: string}) {
  const t = useTranslations('Account'), [shown, setShown] = useState(false), id = useId();
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <span className="password-input">
      <input id={id} name={name} type={shown ? 'text' : 'password'} autoComplete={autoComplete} minLength={minLength} maxLength={maxLength} required aria-describedby={hint ? `${id}-hint` : undefined}/>
      <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label={shown ? t('hidePassword') : t('showPassword')}><Icon name="eye"/></button>
    </span>
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>;
}
