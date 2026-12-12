'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {trackOrder} from '@/app/[locale]/siparis-takibi/actions';
import {Icon} from '@/components/ui';
import {OrderTrackingCard} from './order-tracking-card';
export function GuestOrderTracking(){
 const t=useTranslations('Tracking'),[state,action,pending]=useActionState(trackOrder,{order:null,error:false});
 return <section className="tracking-panel guest-tracking" aria-labelledby="guest-tracking-title">
  <h2 id="guest-tracking-title">{t('guestTitle')}</h2><p>{t('guestIntro')}</p>
  <form action={action} className="tracking-form">
   <label className="field">{t('reference')}<input name="reference" required maxLength={20} placeholder="#1024" autoComplete="off"/></label>
   <label className="field">{t('code')}<input name="code" required minLength={36} maxLength={36} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"/></label>
   <button className="button" disabled={pending}>{t(pending?'loading':'submit')}<Icon name="search"/></button>
  </form>
  <p className="tracking-security-note"><Icon name="lock"/>{t('keepCode')}</p>
  {state.error&&<p className="auth-notice auth-notice-error" role="alert">{t('error')}</p>}
  {state.order&&<div role="status" className="tracking-result"><OrderTrackingCard order={state.order}/></div>}
 </section>;
}
