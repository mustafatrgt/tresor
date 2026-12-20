import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {Breadcrumbs, type Crumb} from '@/components/breadcrumbs';
import {categoryPresentation} from '@/lib/category-presentation';

/** The category's short name, as the menu, the chips and the breadcrumbs show it. */
export async function categoryTitle(category: string) {
 const view=categoryPresentation(category,'');
 const t=await getTranslations('CategoryHero'),c=await getTranslations('CategoryMenu'),s=await getTranslations('Shop');
 return view.categoryKey?c(view.categoryKey):category==='douceurs'?s('standardProducts'):category==='cadeaux'?t('giftsTitle'):t('collectionTitle');
}

/** The category's one-line description under its title; also its meta description when the page has no copy of its own. */
export async function categoryLead(category: string) {
 return (await getTranslations('CategoryHero'))(`messages.${categoryPresentation(category,'').copyKey}`);
}

/**
 * The banner over a collection. `heading` is the page's h1 when its copy names one (it differs from the short
 * name the breadcrumbs use); `parent` is the step between home and this page.
 */
export async function CategoryHero({category,heading,parent}:{category:string;heading?:string;parent?:Crumb}) {
 const view=categoryPresentation(category,'');
 const t=await getTranslations('CategoryHero'),n=await getTranslations('Nav');
 const title=await categoryTitle(category);
 return <>
  <Breadcrumbs className="category-breadcrumbs" label={n('breadcrumb')} items={parent?[{label:n('home'),href:'/'},parent,{label:title}]:[{label:n('home'),href:'/'},{label:heading??title}]}/>
  <section className={`category-hero category-hero-${view.theme}`} aria-labelledby="category-title">
   <div className="category-hero-art"><Image src={`/images/categories/${view.theme}.webp`} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1400px) 90vw, 1280px" priority/><div className="category-hero-shade"/></div>
   <div className="category-hero-copy"><span className="eyebrow">TRÉSOR <span aria-hidden="true">✦</span> {t('eyebrow')}</span><h1 id="category-title">{heading??title}</h1><div className="category-hero-rule" aria-hidden="true"/><p>{t(`messages.${view.copyKey}`)}</p></div>
  </section>
 </>;
}
