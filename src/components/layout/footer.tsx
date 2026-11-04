import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {occasions} from '@/lib/catalog';
import {legalPages} from '@/lib/legal-pages';
export async function Footer() {
  const l = await getTranslations('Legal'); const t = await getTranslations('Footer'); const n = await getTranslations('Nav'); const o = await getTranslations('Occasions');
  return <footer className="site-footer"><div className="container footer-grid"><div className="footer-brand"><Link href="/" aria-label="Trésor"><span className="brand-mark"><Image src="/images/logo.webp" alt="Trésor — L’art d’offrir" width={852} height={371} sizes="(max-width: 899px) 317px, 280px" className="brand-image"/></span></Link><p>{t('description')}</p></div><div><h2>{t('collection')}</h2><Link href="/koleksiyonlar">{n('collections')}</Link><Link href="/kutunu-tasarla">{n('boxes')}</Link><Link href="/hikayemiz">{n('about')}</Link></div><div><h2>{n('occasions')}</h2>{occasions.slice(0, 3).map(day => <Link href={`/koleksiyonlar?occasion=${day}`} key={day}>{o(day)}</Link>)}</div><div><h2>{t('help')}</h2><Link href="/yardim#teslimat">{t('delivery')}</Link><Link href="/yardim">{t('faq')}</Link><Link href="/yardim#iletisim">{t('contact')}</Link><p className="footer-note">{t('note')}</p></div><div className="footer-privacy"><h2><Link href="/gizlilik">{l('title')}</Link></h2>{legalPages.map(page=><Link key={page.slug} href={`/gizlilik/${page.slug}`}>{l(`pages.${page.key}.title`)}</Link>)}</div></div><div className="container footer-bottom"><span>{t('copyright', {year: 2026})}</span><span>Douceurs · Fleurs · Cadeaux</span><Link href="/yardim">{n('help')} ↗</Link></div></footer>;
}
