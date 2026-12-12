import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/panel-navigation';
import {periods} from '@/lib/admin/analytics';

/** Period and test-order switches; plain links, so every view can be bookmarked and shared. */
export async function PeriodControls({base, days, tests}: {base: string; days: number; tests: boolean}) {
  const t = await getTranslations('AdminShell');
  const href = (d: number, test: boolean) => ({pathname: base, query: {...(d !== 30 ? {gun: String(d)} : {}), ...(test ? {test: '1'} : {})}});
  return <div className="admin-period">
    <nav className="admin-segments" aria-label={t('periodLabel')}>
      {periods.map(d => <Link key={d} href={href(d, tests)} aria-current={d === days ? 'page' : undefined}>{t('periodDays', {days: d})}</Link>)}
    </nav>
    <Link href={href(days, !tests)} className="admin-toggle" data-on={tests ? '' : undefined}><span aria-hidden="true"/>{t('includeTests')}</Link>
  </div>;
}
