import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {occasions} from '@/lib/catalog';
export async function Footer() {
  const t = await getTranslations('Footer'); const n = await getTranslations('Nav'); const o = await getTranslations('Occasions');
  return <footer className="site-footer"><div className="container footer-grid"><div className="footer-brand"><Link href="/" aria-label="Trésor"><Image src="/images/logo.webp" alt="Trésor — L’art d’offrir · Douceurs, Fleurs, Cadeaux" width={280} height={122} sizes="(max-width: 599px) 280px, (max-width: 899px) 280px, 25vw"/></Link><p>{t('description')}</p></div><div><h2>{t('collection')}</h2><Link href="/koleksiyonlar">{n('collections')}</Link><Link href="/kutunu-tasarla">{n('boxes')}</Link><Link href="/hikayemiz">{n('about')}</Link></div><div><h2>{n('occasions')}</h2>{occasions.slice(0, 3).map(day => <Link href={`/koleksiyonlar?occasion=${day}`} key={day}>{o(day)}</Link>)}</div><div><h2>{t('help')}</h2><Link href="/yardim#teslimat">{t('delivery')}</Link><Link href="/yardim">{t('faq')}</Link><Link href="/yardim#iletisim">{t('contact')}</Link><p className="footer-note">{t('note')}</p></div></div><div className="container footer-bottom"><span>{t('copyright', {year: 2026})}</span><span>Douceurs · Fleurs · Cadeaux</span><Link href="/yardim">{n('help')} ↗</Link></div></footer>;
}
