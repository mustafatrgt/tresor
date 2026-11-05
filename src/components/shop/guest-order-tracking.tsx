'use client';
import {useActionState} from 'react';
import {useTranslations} from 'next-intl';
import {trackOrder} from '@/app/[locale]/siparis-takibi/actions';
import {OrderTrackingCard} from './order-tracking-card';
export function GuestOrderTracking(){
 const t=useTranslations('Tracking'),[state,action,pending]=useActionState(trackOrder,{order:null,error:false});
 return <section className="guest-tracking"><h2>{t('guestTitle')}</h2><p>{t('guestIntro')}</p><form action={action} className="tracking-form"><label className="field">{t('reference')}<input name="reference" required maxLength={20} placeholder="TEST-12" autoComplete="off"/></label><label className="field">{t('code')}<input name="code" required minLength={36} maxLength={36} autoComplete="off" autoCapitalize="none" spellCheck={false}/></label><button className="button" disabled={pending}>{t(pending?'loading':'submit')}</button></form><p className="tracking-security-note">{t('keepCode')}</p>{state.error&&<p className="notice" role="alert">{t('error')}</p>}{state.order&&<div role="status"><OrderTrackingCard order={state.order}/></div>}</section>;
}
