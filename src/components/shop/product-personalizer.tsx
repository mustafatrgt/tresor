'use client';
import {useRef,useState} from 'react';
import {useLocale,useTranslations} from 'next-intl';
import {Link} from '@/i18n/navigation';
import {money,occasions,purchasable,type Occasion} from '@/lib/catalog';
import {specialDayGroups} from '@/lib/menu-categories';
import {isPersonalizationExtra,personalizationPlan} from '@/lib/personalization';
import {useCart} from './cart-provider';
import {ProductVisual} from './product-visual';
import {Money} from './merch';
import {Icon} from '@/components/ui';
const aliases:Record<string,string>={'ogretmenler-gunu':'teachers','anneler-gunu':'mothers','sevgiliye-ozel':'valentines','dogum-gunu':'birthday','yil-donumu':'anniversary'};
const steps=['product','occasion','extras','note','review'] as const;
const suggestions=['suggestion','suggestion2','suggestion3'] as const;
export function ProductPersonalizer({initialOccasion}:{initialOccasion?:string}){
 const t=useTranslations('Personalizer'),p=useTranslations('Products'),o=useTranslations('Occasions'),d=useTranslations('SpecialDays'),b=useTranslations('Builder'),locale=useLocale();
 const {catalogue,bag,add,ready}=useCart();const bases=catalogue.filter(product=>product.kind==='standard'&&purchasable(product)),extras=bag.filter(isPersonalizationExtra);
 const [baseId,setBaseId]=useState(bases[0]?.id??''),[occasion,setOccasion]=useState<Occasion>(occasions.includes(initialOccasion as Occasion)?initialOccasion as Occasion:'birthday'),[extraIds,setExtraIds]=useState<string[]>([]),[message,setMessage]=useState(''),[step,setStep]=useState(0),[added,setAdded]=useState(false),[search,setSearch]=useState('');
 const heading=useRef<HTMLHeadingElement>(null);
 const plan=personalizationPlan(bag,baseId,extraIds,occasion,message);
 const name=(id:string)=>p.raw(`${id}.name`) as string;
 function move(next:number){setStep(next);setAdded(false);requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'nearest',behavior:'smooth'});});}
 const query=search.trim().toLocaleLowerCase(locale);
 return <div className="builder product-personalizer">
  <ol className="builder-steps" aria-label={t('title')}>{steps.map((key,index)=><li key={key} data-state={index<step?'done':index===step?'current':'todo'}><button type="button" onClick={()=>move(index)} aria-current={step===index?'step':undefined}><span className="builder-step-meta"><span className="builder-step-dot" aria-hidden="true">{index<step?<Icon name="check"/>:index+1}</span><span className="builder-step-label">{t(key)}</span></span><span className="builder-step-bar" aria-hidden="true"/></button></li>)}</ol>
  <div className="builder-layout"><div className="builder-controls"><span className="eyebrow">{b('step',{current:step+1})} · {t(steps[step])}</span><h2 ref={heading} tabIndex={-1}>{t(`${steps[step]}Title`)}</h2>
  {step===0&&<><p className="field-hint">{t('ownBox')}</p><fieldset><legend className="sr-only">{t('product')}</legend><div className="personalizer-products">{bases.map(product=><label key={product.id} className="personalizer-product"><input type="radio" name="base-product" checked={baseId===product.id} onChange={()=>{setBaseId(product.id);setAdded(false);}}/><span className="personalizer-thumb"><ProductVisual image={product.image} name={name(product.id)} sizes="(max-width:699px) 45vw, 220px"/><span className="personalizer-tick" aria-hidden="true"><Icon name="check"/></span></span><strong>{name(product.id)}</strong><Money cents={product.price!} locale={locale} className="personalizer-price"/></label>)}</div></fieldset>{!bases.length&&<p role="status">{t('unavailable')}</p>}</>}
  {step===1&&<><label className="field builder-occasion-search"><span>{b('findOccasion')}</span><input type="search" value={search} onChange={event=>setSearch(event.target.value)}/></label><div className="builder-occasion-list" role="region" tabIndex={0} aria-label={b('allOccasions')}>{specialDayGroups.map(group=>{const days=group.ids.map(id=>(aliases[id]??id) as Occasion).filter(day=>o(day).toLocaleLowerCase(locale).includes(query));return days.length?<fieldset key={group.key}><legend>{d(group.key)}</legend><div className="choice-grid occasion-choices">{days.map(day=><label key={day} className="choice builder-occasion-choice"><input type="radio" name="personalizer-occasion" checked={occasion===day} onChange={()=>setOccasion(day)}/><span className="occasion-choice-mark" aria-hidden="true">✦</span><strong>{o(day)}</strong></label>)}</div></fieldset>:null;})}{!occasions.some(day=>o(day).toLocaleLowerCase(locale).includes(query))&&<p role="status">{b('noOccasion')}</p>}</div></>}
  {step===2&&<><p className="field-hint">{t('extrasHint')}</p><div className="personalizer-extras">{extras.map(product=><label key={product.id} className="personalizer-extra"><input type="checkbox" checked={extraIds.includes(product.id)} onChange={()=>setExtraIds(old=>old.includes(product.id)?old.filter(id=>id!==product.id):[...old,product.id])}/><span className="personalizer-extra-thumb"><ProductVisual image={product.image} name={name(product.id)} sizes="96px"/></span><span className="personalizer-extra-copy"><strong>{name(product.id)}</strong><small>+ {money(product.price!,locale)}</small></span><span className="personalizer-tick" aria-hidden="true"><Icon name="check"/></span></label>)}</div>{!extras.length&&<p>{t('noExtras')}</p>}</>}
  {step===3&&<div className="personalizer-note"><label className="field"><span>{t('note')}</span><textarea rows={5} maxLength={120} value={message} placeholder={b('messageHint')} onChange={event=>setMessage(event.target.value)}/><small>{t('noteHint')}<span>{message.length} / 120</span></small></label><p className="personalizer-suggestions-label">{t('suggestions')}</p><div className="message-suggestions">{suggestions.map(key=><button type="button" key={key} aria-pressed={message===b(key)} onClick={()=>setMessage(b(key))}>{b(key)}</button>)}</div></div>}
  {step===4&&plan&&<dl className="personalizer-review">
   <div><dt>{t('product')}</dt><dd>{name(plan.base.id)}<small>{t('ownBox')}</small></dd><dd className="personalizer-review-price">{money(plan.base.price!,locale)}</dd></div>
   <div><dt>{t('occasion')}</dt><dd>{o(occasion)}</dd></div>
   {plan.products.length>1&&<div><dt>{t('extras')}</dt><dd>{plan.products.slice(1).map(product=><span key={product.id}>{name(product.id)}</span>)}</dd><dd className="personalizer-review-price">{money(plan.products.slice(1).reduce((sum,product)=>sum+product.price!,0),locale)}</dd></div>}
   <div><dt>{t('note')}</dt><dd>{message?<q>{message}</q>:<button type="button" className="text-link" onClick={()=>move(3)}>{t('addNote')}</button>}</dd></div>
   <p>{t('separateItems')}</p>
  </dl>}
  {added&&<div role="status" className="add-feedback"><p>{t('added')}</p><Link href="/sepet" className="button">{t('goCart')}<Icon name="arrow"/></Link></div>}
  </div>
  <aside className="builder-preview personalizer-preview" aria-label={t('previewLabel')}>{plan&&<>
   <div className="personalizer-window"><div className="personalizer-preview-image"><ProductVisual image={plan.base.image} name={name(plan.base.id)} sizes="(max-width:899px) 90vw, 440px"/></div><span className="personalizer-occasion">✦ {o(occasion)}</span>{message&&<div className="message-card"><span>{b('card')}</span><p>{message}</p></div>}</div>
   <div className="personalizer-preview-copy"><h3>{name(plan.base.id)}</h3>
    <ul className="personalizer-lines"><li><span>{name(plan.base.id)}</span><span>{money(plan.base.price!,locale)}</span></li>{plan.products.slice(1).map(product=><li key={product.id}><span>{name(product.id)}</span><span>{money(product.price!,locale)}</span></li>)}</ul>
    <div className="personalizer-preview-total"><span>{t('total')}</span><strong><Money cents={plan.total} locale={locale}/></strong></div></div>
  </>}</aside></div>
  <div className="builder-bottom"><div><span className="eyebrow">{t('total')}</span><strong><Money cents={plan?.total??0} locale={locale}/></strong><small>{t('pricing')}</small></div><div className="builder-buttons"><button type="button" className="button button-outline" disabled={step===0} onClick={()=>move(step-1)}>{b('back')}</button><button type="button" className="button" disabled={!ready||!plan||added} onClick={()=>{if(step<4)move(step+1);else if(plan){plan.items.forEach(item=>add(item));setAdded(true);}}}>{step===4?t('add'):b('next')}<Icon name={step===4?'bag':'arrow'}/></button></div></div></div>;
}
