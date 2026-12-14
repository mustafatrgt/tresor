'use client';
import {useEffect, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {useFormStatus} from 'react-dom';
import {bulkProducts} from '@/app/[locale]/panel/urunler/actions';
import {getPathname} from '@/i18n/panel-navigation';
import {shopOps, trashOps, vatRates, type BulkOp} from '@/lib/admin/product-bulk';

/** The row checkboxes sit in the table and join this form through their `form` attribute (forms can't nest). */
const boxes = (form: string) => [...document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name=ids][form="${form}"]`)];
const ticked = (form: string) => boxes(form).filter(item => item.checked);
const announce = () => document.dispatchEvent(new Event('change'));

/** Ticks or clears every product shown; half-ticked while only some are. */
export function BulkSelectAll({form, label}: {form: string; label: string}) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const sync = () => {
      const all = boxes(form), on = all.filter(item => item.checked).length;
      if (!box.current) return;
      box.current.checked = all.length > 0 && on === all.length;
      box.current.indeterminate = on > 0 && on < all.length;
    };
    sync();
    document.addEventListener('change', sync);
    return () => document.removeEventListener('change', sync);
  }, [form]);
  return <input ref={box} type="checkbox" className="pl-check" aria-label={label} onChange={event => {
    const on = event.currentTarget.checked;
    for (const item of boxes(form)) item.checked = on;
    announce();
  }}/>;
}

function Apply({label, danger}: {label: string; danger?: boolean}) {
  const t = useTranslations('ProductBulk'), {pending} = useFormStatus();
  return <button className={`button${danger ? ' pl-danger' : ' button-light'}`} disabled={pending}>{pending ? t('applying') : label}</button>;
}

const groups: {key: string; ops: readonly BulkOp[]}[] = [
  {key: 'status', ops: ['status', 'pin', 'unpin']},
  {key: 'catalog', ops: ['categoryAdd', 'categoryRemove', 'kind', 'vat']},
  {key: 'price', ops: ['price', 'discount', 'undiscount']},
  {key: 'other', ops: ['trash']}
];

/**
 * Appears once products are ticked: how many, an action with its own fields, apply, clear the selection and export.
 * In the trash only restore and delete for good are offered; delete for good asks once more.
 */
export function ProductBulkBar({id, trash, categories}: {id: string; trash: boolean; categories: {id: string; name: string}[]}) {
  const t = useTranslations('ProductBulk'), a = useTranslations('Admin'), locale = useLocale();
  const [count, setCount] = useState(0), [op, setOp] = useState<BulkOp | ''>(''), [confirming, setConfirming] = useState(false);
  const [mode, setMode] = useState<'percent' | 'amount'>('percent');
  useEffect(() => {
    // A changed selection asks for the delete confirmation again.
    const sync = () => {setCount(ticked(id).length); setConfirming(false);};
    // The browser may bring back ticks on a return visit; they are counted once the page is drawn.
    const frame = requestAnimationFrame(() => setCount(ticked(id).length));
    document.addEventListener('change', sync);
    return () => {cancelAnimationFrame(frame); document.removeEventListener('change', sync);};
  }, [id]);

  const available = trash ? trashOps : shopOps;
  const exportUrl = () => {
    const query = new URLSearchParams(ticked(id).map(item => ['ids', item.value]));
    return `${getPathname({href: '/panel/urunler/disa-aktar', locale})}?${query}`;
  };

  return <form id={id} action={bulkProducts} className="pl-bulk" hidden={!count} onSubmit={event => {
    if (op === 'purge' && !confirming) { event.preventDefault(); setConfirming(true); }
  }}>
    <div className="pl-bulk-row">
      <strong>{t('selected', {count})}</strong>
      <label className="pl-bulk-field">
        <span className="sr-only">{t('action')}</span>
        <select name="op" value={op} required onChange={event => {setOp(event.currentTarget.value as BulkOp | ''); setConfirming(false);}}>
          <option value="" disabled>{t('choose')}</option>
          {trash ? available.map(value => <option key={value} value={value}>{t(`ops.${value}`)}</option>)
            : groups.map(group => <optgroup key={group.key} label={t(`groups.${group.key}`)}>
              {group.ops.map(value => <option key={value} value={value}>{t(`ops.${value}`)}</option>)}
            </optgroup>)}
        </select>
      </label>

      {op === 'status' && <label className="pl-bulk-field"><span>{t('newStatus')}</span>
        <select name="status" defaultValue="active">{(['active', 'draft', 'archived'] as const).map(value => <option key={value} value={value}>{a(value)}</option>)}</select></label>}
      {(op === 'categoryAdd' || op === 'categoryRemove') && <label className="pl-bulk-field"><span>{t('category')}</span>
        <select name="category" required defaultValue="">{[<option key="" value="" disabled>{t('chooseCategory')}</option>, ...categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)]}</select></label>}
      {op === 'kind' && <label className="pl-bulk-field"><span>{t('kind')}</span>
        <select name="kind" defaultValue="gift">{(['gift', 'standard', 'addon'] as const).map(value => <option key={value} value={value}>{a(value)}</option>)}</select></label>}
      {op === 'vat' && <label className="pl-bulk-field"><span>{t('vat')}</span>
        <select name="vat" defaultValue="">{[<option key="" value="">{t('vatDefault')}</option>, ...vatRates.map(rate => <option key={rate} value={rate}>%{rate}</option>)]}</select></label>}
      {op === 'price' && <>
        <label className="pl-bulk-field"><span className="sr-only">{t('direction')}</span>
          <select name="direction" defaultValue="up"><option value="up">{t('up')}</option><option value="down">{t('down')}</option></select></label>
        <label className="pl-bulk-field pl-bulk-number"><span className="sr-only">{t('value')}</span>
          <input name="value" type="number" inputMode="decimal" min={1} max={mode === 'percent' ? 500 : 1000000} step={1} required placeholder={mode === 'percent' ? '10' : '100'}/></label>
        <label className="pl-bulk-field"><span className="sr-only">{t('unit')}</span>
          <select name="mode" value={mode} onChange={event => setMode(event.currentTarget.value === 'amount' ? 'amount' : 'percent')}><option value="percent">%</option><option value="amount">TL</option></select></label>
      </>}
      {op === 'discount' && <label className="pl-bulk-field pl-bulk-number"><span>{t('discount')}</span>
        <input name="percent" type="number" inputMode="numeric" min={1} max={90} step={1} required placeholder="20"/><span aria-hidden="true">%</span></label>}

      {op && <Apply label={op === 'purge' ? (confirming ? t('confirmYes') : t('ops.purge')) : t('apply')} danger={op === 'purge' || op === 'trash'}/>}
      <span className="pl-bulk-tools">
        <a href="#" className="text-link" onClick={event => { event.preventDefault(); window.location.href = exportUrl(); }}>{t('export')}</a>
        <button type="button" className="text-link" onClick={() => { for (const item of boxes(id)) item.checked = false; announce(); }}>{t('clear')}</button>
      </span>
    </div>
    {op && (confirming || ['price', 'discount', 'undiscount', 'trash'].includes(op)) && <p className="pl-bulk-hint" role={confirming ? 'alert' : undefined}>
      {confirming ? t('confirmPurge', {count}) : t(`hints.${op as 'price' | 'discount' | 'undiscount' | 'trash'}`)}
      {confirming && <button type="button" className="text-link" onClick={() => setConfirming(false)}>{t('cancel')}</button>}
    </p>}
  </form>;
}
