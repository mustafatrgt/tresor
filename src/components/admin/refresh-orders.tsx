'use client';
import {useTransition} from 'react';
import {useTranslations} from 'next-intl';
import {useRouter} from '@/i18n/panel-navigation';
export function RefreshOrders(){const router=useRouter(),t=useTranslations('OrderAdmin'),[pending,startTransition]=useTransition();return <button type="button" className="button" disabled={pending} onClick={()=>startTransition(()=>router.refresh())}>{t(pending?'refreshing':'refresh')}</button>;}
