import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {categoryPresentation} from '@/lib/category-presentation';
export async function CategoryHero({category,occasion}:{category:string;occasion:string}) {
 const view=categoryPresentation(category,occasion);
 const t=await getTranslations('CategoryHero'),c=await getTranslations('CategoryMenu'),o=await getTranslations('Occasions'),n=await getTranslations('Nav'),s=await getTranslations('Shop');
 const title=view.categoryKey?c(view.categoryKey):view.occasionKey?o(view.occasionKey):category==='douceurs'?s('standardProducts'):category==='cadeaux'?t('giftsTitle'):t('collectionTitle');
 return <>
  <nav className="breadcrumbs category-breadcrumbs" aria-label={s('collection')}><Link href="/">{n('home')}</Link><span aria-hidden="true">/</span><Link href="/koleksiyonlar">{s('collection')}</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
  <section className={`category-hero category-hero-${view.theme}`} aria-labelledby="category-title">
   <div className="category-hero-art"><Image src={`/images/categories/${view.theme}.webp`} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1400px) 90vw, 1280px" priority/><div className="category-hero-shade"/></div>
   <div className="category-hero-copy"><span className="eyebrow">TRÉSOR <span aria-hidden="true">✦</span> {t('eyebrow')}</span><h1 id="category-title">{title}</h1><div className="category-hero-rule" aria-hidden="true"/><p>{t(`messages.${view.copyKey}`)}</p></div>
  </section>
 </>;
}
