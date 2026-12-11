'use client';
import {useTranslations} from 'next-intl';

/** Shown instantly while a panel page loads: the page's outline with a soft sheen, so nothing jumps when it arrives. */
export default function PanelLoading() {
  const t = useTranslations('AdminShell');
  return <div className="admin-skeleton" role="status" aria-live="polite">
    <span className="sr-only">{t('loading')}</span>
    <div className="admin-skeleton-head"><i style={{width: '38%'}}/><i style={{width: '24%'}}/></div>
    <div className="admin-skeleton-hero"><i style={{width: '18%'}}/><i style={{width: '30%', height: 40}}/><b/></div>
    <div className="admin-skeleton-grid"><b/><b/><b/></div>
  </div>;
}
