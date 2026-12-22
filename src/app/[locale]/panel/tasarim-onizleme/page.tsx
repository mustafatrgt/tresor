import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from '@/i18n/panel-navigation';
import {staffSession} from '@/lib/supabase/server';
import {specialDayGroups, menuCategories} from '@/lib/menu-categories';
import {categoryHref} from '@/lib/collection-pages';
import {AdminPageHeader} from '@/components/admin/page-header';
import {OccasionPreview} from '@/components/admin/occasion-preview';

export const dynamic = 'force-dynamic';
export const metadata = {robots: {index: false, follow: false}};

export default async function DesignPreview({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  if (!await staffSession()) return redirect({href: '/panel', locale});
  const t = await getTranslations('OccasionPreview');
  const days = await getTranslations('SpecialDays');
  const categories = await getTranslations('CategoryMenu');
  const groups = specialDayGroups.map(group => ({key: group.key, title: days(group.key), lead: days(`${group.key}Lead`), items: group.ids.map(id => ({id, title: categories(menuCategories.find(category => category.id === id)!.key), href: categoryHref(id, locale)}))}));
  return <>
    <AdminPageHeader section={t('section')} title={t('title')} intro={t('intro')}/>
    <OccasionPreview groups={groups} labels={{desktop: t('desktop'), mobile: t('mobile'), eyebrow: t('eyebrow'), heading: t('heading'), lead: t('lead'), discover: t('discover'), choose: t('choose'), top: t('top')}}/>
  </>;
}
