import {getTranslations,setRequestLocale} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {specialDayGroups,menuCategories} from '@/lib/menu-categories';
import {Icon} from '@/components/ui';
import {pageMetadata} from '@/lib/seo';
import {boxBuilderEnabled} from '@/lib/features';
const groupIcon = {family: 'heart', professions: 'spark', celebrations: 'gift'} as const;
export async function generateMetadata({params}:PageProps<'/[locale]/ozel-gunler'>){const {locale}=await params;const t=await getTranslations({locale,namespace:'SpecialDays'});return pageMetadata(locale,'/ozel-gunler',t('title'),t('intro'));}
export default async function SpecialDaysPage({params}:PageProps<'/[locale]/ozel-gunler'>){
 const {locale}=await params;setRequestLocale(locale);const t=await getTranslations('SpecialDays'),c=await getTranslations('CategoryMenu'),n=await getTranslations('Nav');
 return <main id="main" className="container page-section special-days-page">
  <div className="page-intro"><span className="eyebrow">{t('eyebrow')}</span><h1>{t('title')}</h1><p>{t('intro')}</p></div>
  {specialDayGroups.map(group=><section key={group.key} className="occasion-group" aria-labelledby={`days-${group.key}`}>
   <header className="occasion-group-head">
    <span className="occasion-group-icon" aria-hidden="true"><Icon name={groupIcon[group.key]}/></span>
    <div><h2 id={`days-${group.key}`}>{t(group.key)}</h2><p>{t(`${group.key}Lead`)}</p></div>
    <span className="occasion-group-count">{t('count',{count:group.ids.length})}</span>
   </header>
   <ul className="occasion-tiles">{group.ids.map(id=>{const category=menuCategories.find(item=>item.id===id)!;return <li key={id}><Link className="occasion-tile" href={{pathname:'/koleksiyonlar',query:{category:id}}}><span className="occasion-tile-mark" aria-hidden="true">✦</span><strong>{c(category.key)}</strong><span className="occasion-tile-cta">{t('seeGifts')}<Icon name="arrow"/></span></Link></li>;})}</ul>
  </section>)}
  {boxBuilderEnabled && <aside className="occasion-cta"><span className="occasion-cta-mark" aria-hidden="true">✦</span><div><h2>{t('ctaTitle')}</h2><p>{t('ctaText')}</p></div><Link href="/kutunu-tasarla" className="button button-light">{n('boxes')}<Icon name="arrow"/></Link></aside>}
 </main>;
}
