import {getTranslations,setRequestLocale} from 'next-intl/server';
import {OccasionPreview} from '@/components/admin/occasion-preview';
import {specialDayGroups,menuCategories} from '@/lib/menu-categories';
import {categoryHref} from '@/lib/collection-pages';

import {Breadcrumbs} from '@/components/breadcrumbs';
import {BreadcrumbJsonLd,pageMetadata} from '@/lib/seo';

export async function generateMetadata({params}:PageProps<'/[locale]/ozel-gunler'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'SpecialDays'});return pageMetadata(locale,'/ozel-gunler',t('title'),t('intro'));}
/** Every special day in its group, each leading to its own page. Reached from the page copy and breadcrumbs, not the menu. */
export default async function SpecialDaysPage({params}:PageProps<'/[locale]/ozel-gunler'>){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('SpecialDays'),c=await getTranslations('CategoryMenu'),n=await getTranslations('Nav');
 const preview = await getTranslations('OccasionPreview');
 const groups = specialDayGroups.map(group => ({key: group.key, title: t(group.key), lead: t(`${group.key}Lead`), items: group.ids.map(id => ({id, title: c(menuCategories.find(category => category.id === id)!.key), href: categoryHref(id, locale)}))}));
 return <main id="main" className="container page-section special-days-page">
  <Breadcrumbs label={n('breadcrumb')} items={[{label:n('home'),href:'/'},{label:t('eyebrow')}]}/>
  <OccasionPreview storefront groups={groups} labels={{desktop: preview('desktop'), mobile: preview('mobile'), eyebrow: preview('eyebrow'), heading: preview('heading'), lead: preview('lead'), discover: preview('discover'), choose: preview('choose'), top: preview('top')}}/>
  <BreadcrumbJsonLd locale={locale} items={[{name:n('home'),page:'/'},{name:t('eyebrow'),page:'/ozel-gunler'}]}/>
 </main>;
}
