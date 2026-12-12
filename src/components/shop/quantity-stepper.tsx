'use client';
import {useTranslations} from 'next-intl';
import {Icon} from '@/components/ui';

/** The one quantity control used across the shop: round − / + buttons around the count. */
export function QuantityStepper({value,onChange,min=1,max=20,size}:{value:number;onChange:(value:number)=>void;min?:number;max?:number;size?:'lg'}){
 const t=useTranslations('Shop');
 return <div className="qty-stepper" data-size={size} role="group" aria-label={t('quantity')}>
  <button type="button" aria-label={t('decrease')} disabled={value<=min} onClick={()=>onChange(Math.max(min,value-1))}><Icon name="minus"/></button>
  <output key={value} aria-live="polite">{value}</output>
  <button type="button" aria-label={t('increase')} disabled={value>=max} onClick={()=>onChange(Math.min(max,value+1))}><Icon name="plus"/></button>
 </div>;
}
