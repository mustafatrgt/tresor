import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Link, getPathname, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {isAdminRole} from '@/lib/admin/permissions';
import {packagingBySlug, type PackagingSide} from '@/lib/packaging/catalog';
import {AdminPageHeader} from '@/components/admin/page-header';
import {BoxMockup} from '@/components/admin/box-mockup/box-mockup';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** One box's packaging page: folded in 3D from its print files. Owners and admins only (unreleased designs). */
export default async function PackagingItemPage({params}: PageProps<'/[locale]/panel/ambalaj/[slug]'>) {
  const {locale, slug} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session || !isAdminRole(session.role)) return redirect({href: '/panel', locale});
  const packaging = packagingBySlug(slug);
  if (!packaging) notFound();
  const t = await getTranslations('Packaging');
  const cm = (mm: number) => new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(mm / 10);
  const {width, depth, height} = packaging.size;
  const texture = (side: PackagingSide) => getPathname({href: `/panel/ambalaj/${slug}/doku/${side}`, locale});
  const name = t(`items.${packaging.slug}.name`);
  return <>
    <AdminPageHeader section={<Link href="/panel/ambalaj">{t('title')}</Link>} title={name}
      intro={t('itemIntro', {kind: t(`items.${packaging.slug}.kind`), width: cm(width), depth: cm(depth), height: cm(height)})}/>
    <BoxMockup outsideUrl={texture('dis')} insideUrl={packaging.prints.ic ? texture('ic') : undefined} separatorUrl={packaging.prints.ayirici ? texture('ayirici') : undefined} portionUrl={packaging.prints.porsiyon ? texture('porsiyon') : undefined} name={name} fileName={packaging.slug}/>
  </>;
}
