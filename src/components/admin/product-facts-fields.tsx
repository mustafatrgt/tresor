'use client';
import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {FactIcon} from '@/components/fact-icons';
import {allergens, levelOf, type Allergen, type AllergenLevel, type ProductFacts} from '@/lib/commerce/product-facts';

const levels: AllergenLevel[] = ['none', 'contains', 'traces'];

/** Product weight, boxed weight, product size and storage advice. Field names match factsFromForm. */
export function MeasureFields({facts}: {facts: ProductFacts}) {
  const t = useTranslations('ProductFacts');
  const weight = (name: 'weight' | 'boxWeight', value?: number) =>
    <label className="pf-tile">
      <span className="pf-tile-head"><span className="pf-tile-icon"><FactIcon name={name}/></span><span><strong>{t(name)}</strong><small>{t(`${name}Hint`)}</small></span></span>
      <span className="pf-unit"><input name={name} type="number" inputMode="numeric" min={1} max={50000} step={1} defaultValue={value ?? ''} placeholder={t(`${name}Placeholder`)}/><i>g</i></span>
    </label>;
  return <div className="pf-measures">
    <input type="hidden" name="facts" value="1"/>
    <div className="pf-tiles">
      {weight('weight', facts.weight)}
      <label className="pf-tile">
        <span className="pf-tile-head"><span className="pf-tile-icon"><FactIcon name="pieces"/></span><span><strong>{t('pieces')}</strong><small>{t('piecesHint')}</small></span></span>
        <span className="pf-unit"><input name="pieces" type="number" inputMode="numeric" min={1} max={100} step={1} defaultValue={facts.pieces ?? ''} placeholder={t('piecesPlaceholder')}/><i>{t('piecesUnit')}</i></span>
      </label>
      {weight('boxWeight', facts.boxWeight)}
      <fieldset className="pf-tile pf-size">
        <legend className="pf-tile-head"><span className="pf-tile-icon"><FactIcon name="size"/></span><span><strong>{t('size')}</strong><small>{t('sizeHint')}</small></span></legend>
        <div className="pf-size-sides">
          {(['w', 'l', 'h'] as const).map((side, i) => <span key={side} className="pf-size-side">
            {i > 0 && <b aria-hidden="true">×</b>}
            <label className="pf-unit"><span className="sr-only">{t(`size_${side}`)}</span>
              <input name={`size${side.toUpperCase()}`} type="number" inputMode="decimal" min={0.1} max={300} step={0.1} defaultValue={facts.size?.[side] ?? ''} placeholder={t(`size_${side}`)}/><i>cm</i>
            </label>
          </span>)}
        </div>
      </fieldset>
    </div>
    <div className="pf-storage">
      <span className="pf-tile-head"><span className="pf-tile-icon"><FactIcon name="storage"/></span><span><strong>{t('storage')}</strong><small>{t('storageHint')}</small></span></span>
      <div className="admin-form-grid">
        <label className="admin-field"><span>{t('storageTr')}</span><textarea name="storageTr" rows={2} maxLength={300} defaultValue={facts.storage?.tr ?? ''} placeholder={t('storagePlaceholder')}/></label>
        <label className="admin-field"><span>{t('storageEn')}</span><textarea name="storageEn" rows={2} maxLength={300} defaultValue={facts.storage?.en ?? ''} placeholder="Keep refrigerated (2–4 °C); best within 3 days."/></label>
      </div>
    </div>
  </div>;
}

/**
 * The 14 declarable allergens, each marked as absent, an ingredient, or a possible trace.
 * Nothing is shown in the shop until the confirmation is ticked, so an untouched form never
 * reads as "allergen-free".
 */
export function AllergenFields({facts}: {facts: ProductFacts}) {
  const t = useTranslations('ProductFacts'), a = useTranslations('Allergens');
  const [checked, setChecked] = useState(Boolean(facts.allergens));
  const [values, setValues] = useState<Record<Allergen, AllergenLevel>>(() => Object.fromEntries(allergens.map(x => [x, levelOf(facts, x)])) as Record<Allergen, AllergenLevel>);
  const contains = allergens.filter(x => values[x] === 'contains'), traces = allergens.filter(x => values[x] === 'traces');
  const chips = (items: Allergen[]) => items.map(x => <span key={x} className="pf-chip"><FactIcon name={x}/>{a(`${x}.name`)}</span>);

  return <div className="pf-allergens" data-checked={checked || undefined}>
    <div className="pf-summary" data-empty={!contains.length && !traces.length || undefined}>
      {contains.length > 0 && <p><b>{t('summaryContains')}</b>{chips(contains)}</p>}
      {traces.length > 0 && <p data-level="traces"><b>{t('summaryTraces')}</b>{chips(traces)}</p>}
      {!contains.length && !traces.length && <p>{t('summaryNone')}</p>}
    </div>
    <ul className="pf-allergen-list">{allergens.map(x => <li key={x} data-level={values[x]}>
      <span className="pf-allergen-icon"><FactIcon name={x}/></span>
      <span className="pf-allergen-name"><strong>{a(`${x}.name`)}</strong><small>{a(`${x}.hint`)}</small></span>
      <span className="pf-levels" role="radiogroup" aria-label={a(`${x}.name`)}>
        {levels.map(level => <label key={level} data-level={level}>
          <input type="radio" name={`allergen_${x}`} value={level} checked={values[x] === level} onChange={() => setValues(v => ({...v, [x]: level}))}/>
          <span>{t(`level.${level}`)}</span>
        </label>)}
      </span>
    </li>)}</ul>
    <label className="pf-confirm">
      <input type="checkbox" name="allergensChecked" checked={checked} onChange={e => setChecked(e.currentTarget.checked)}/>
      <span><strong>{t('checked')}</strong><small>{checked ? t('checkedHint') : t('notChecked')}</small></span>
    </label>
  </div>;
}
