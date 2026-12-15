import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, getPathname, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {isAdminRole} from '@/lib/admin/permissions';
import {PACKAGING} from '@/lib/packaging/catalog';
import {AdminPageHeader} from '@/components/admin/page-header';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** Packaging: every product's box, each opening its own 3D mockup. Owners and admins only (unreleased designs). */
export default async function PackagingPage({params}: PageProps<'/[locale]/panel/ambalaj'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session || !isAdminRole(session.role)) return redirect({href: '/panel', locale});
  const t = await getTranslations('Packaging');
  const cm = (mm: number) => new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(mm / 10);
  return <>
    <AdminPageHeader section={t('section')} title={t('title')} intro={t('intro')}/>
    <ul className="packaging-list">{PACKAGING.map(p => {
      const cover = getPathname({href: `/panel/ambalaj/${p.slug}/doku/dis`, locale});
      return <li key={p.slug}>
        <Link href={`/panel/ambalaj/${p.slug}`} className="packaging-card">
          <span className="packaging-card-cover" style={{backgroundImage: `url(${cover})`}} aria-hidden/>
          <span className="packaging-card-copy">
            <strong>{t(`items.${p.slug}.name`)}</strong>
            <small>{t(`items.${p.slug}.kind`)} · {t('size', {width: cm(p.size.width), depth: cm(p.size.depth), height: cm(p.size.height)})}</small>
            <span className="packaging-card-open">{t('open')}</span>
          </span>
        </Link>
      </li>;
    })}</ul>
  </>;
}
