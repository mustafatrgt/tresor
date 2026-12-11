'use client';
import {useSyncExternalStore} from 'react';
import {useTranslations} from 'next-intl';
import {endPreview} from '@/app/[locale]/panel/ayarlar/actions';
import {PREVIEW_COOKIE} from '@/lib/maintenance';
const subscribe = () => () => {};
const previewing = () => document.cookie.split('; ').some(part => part.startsWith(`${PREVIEW_COOKIE}=`));
/** Reminds staff that they are looking past the maintenance page, with a way back out. Pages are static, so the browser checks the cookie. */
export function PreviewBar() {
  const t = useTranslations('Maintenance'), on = useSyncExternalStore(subscribe, previewing, () => false);
  return on ? <form action={endPreview} className="preview-bar"><span>{t('previewing')}</span><button className="text-link">{t('endPreview')}</button></form> : null;
}
