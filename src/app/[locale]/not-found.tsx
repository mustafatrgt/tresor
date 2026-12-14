import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {boxBuilderEnabled} from '@/lib/features';

export default async function NotFound() {
  const t = await getTranslations('Error');
  const n = await getTranslations('Nav');
  return <main id="main" className="container page-section not-found-page">
    <div className="not-found-arch" aria-hidden="true"><span className="not-found-code">404</span><span className="not-found-mark">✦</span></div>
    <div className="not-found-copy">
      <span className="eyebrow">{t('eyebrow')}</span>
      <h1>{t('title')}</h1>
      <p>{t('text')}</p>
      <div className="not-found-actions">
        <Link href="/koleksiyonlar" className="button">{t('collections')}<Icon name="arrow"/></Link>
        <Link href="/" className="button button-outline">{t('home')}</Link>
      </div>
      <nav className="not-found-links" aria-label={t('elsewhere')}>
        <p>{t('elsewhere')}</p>
        <ul>
          <li><Link href="/ozel-gunler"><Icon name="gift"/>{n('occasions')}</Link></li>
          {boxBuilderEnabled && <li><Link href="/kutunu-tasarla"><Icon name="pen"/>{n('boxes')}</Link></li>}
          <li><Link href="/siparis-takibi"><Icon name="courier"/>{n('tracking')}</Link></li>
          <li><Link href="/yardim"><Icon name="spark"/>{n('help')}</Link></li>
        </ul>
      </nav>
    </div>
  </main>;
}
