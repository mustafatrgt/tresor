import {getTranslations, setRequestLocale} from 'next-intl/server';
import {getPathname, redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {isAdminRole} from '@/lib/admin/permissions';
import {AdminPageHeader} from '@/components/admin/page-header';
import {BoxMockup} from '@/components/admin/box-mockup/box-mockup';
import {BOX_MM} from '@/lib/packaging/kaleido-dieline';
export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

/** Packaging mockups: the Kaleido box folded in 3D from its print files. Owners and admins only (unreleased design). */
export default async function PackagingPage({params}: PageProps<'/[locale]/panel/ambalaj'>) {
  const {locale} = await params;
  setRequestLocale(locale);
  const session = await staffSession();
  if (!session || !isAdminRole(session.role)) return redirect({href: '/panel', locale});
  const t = await getTranslations('Packaging');
  const cm = (mm: number) => new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(mm / 10);
  const texture = (side: 'dis' | 'ic') => getPathname({href: `/panel/ambalaj/doku/${side}`, locale});
  return <>
    <AdminPageHeader section={t('section')} title={t('title')}
      intro={t('intro', {width: cm(BOX_MM.width), depth: cm(BOX_MM.depth), height: cm(BOX_MM.height)})}/>
    <BoxMockup outsideUrl={texture('dis')} insideUrl={texture('ic')} fileName={t('fileName')}/>
  </>;
}
