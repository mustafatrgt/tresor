import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {specialDayGroups,menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
import {pageMetadata} from '@/lib/seo';
export async function generateMetadata({params}:PageProps<'/[locale]/ozel-gunler'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'SpecialDays'});return pageMetadata(locale,'/ozel-gunler',t('title'),t('intro'));}
export default async function SpecialDaysPage({params}:PageProps<'/[locale]/ozel-gunler'>){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('SpecialDays'),c=await getTranslations('CategoryMenu');
 return <main id="main" className="container page-section special-days-page"><header><span className="eyebrow">{t('eyebrow')}</span><h1>{t('title')}</h1><p>{t('intro')}</p></header>{specialDayGroups.map(group=><section key={group.key} aria-labelledby={`days-${group.key}`}><h2 id={`days-${group.key}`}>{t(group.key)}</h2><div className="special-days-links">{group.ids.map(id=>{const category=menuCategories.find(item=>item.id===id)!;return <Link key={id} href={{pathname:'/koleksiyonlar',query:{category:id}}}><span>{c(category.key)}</span><Icon name="arrow"/></Link>;})}</div></section>)}</main>;
}
