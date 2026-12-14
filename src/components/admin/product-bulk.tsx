'use client';
import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {useFormStatus} from 'react-dom';
import {trashProducts} from '@/app/[locale]/panel/urunler/actions';
import {AdminIcon} from './admin-nav';

/** The row checkboxes sit in the table and join this form through their `form` attribute (forms can't nest). */
const boxes = (form: string) => [...document.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name=ids][form="${form}"]`)];

/** Ticks or clears every product shown; half-ticked while only some are. */
export function BulkSelectAll({form, label}: {form: string; label: string}) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const sync = () => {
      const all = boxes(form), ticked = all.filter(item => item.checked).length;
      if (!box.current) return;
      box.current.checked = all.length > 0 && ticked === all.length;
      box.current.indeterminate = ticked > 0 && ticked < all.length;
    };
    sync();
    document.addEventListener('change', sync);
    return () => document.removeEventListener('change', sync);
  }, [form]);
  return <input ref={box} type="checkbox" className="pl-check" aria-label={label} onChange={event => {
    const on = event.currentTarget.checked;
    for (const item of boxes(form)) item.checked = on;
    document.dispatchEvent(new Event('change'));
  }}/>;
}

function Submit({count}: {count: number}) {
  const t = useTranslations('ProductTrash'), {pending} = useFormStatus();
  return <button className="button pl-danger" disabled={pending || !count}><AdminIcon name="trash"/>{pending ? t('moving') : t('trashSelected')}</button>;
}

/** Appears once products are ticked: how many, clear the selection, or move them all to the trash. */
export function ProductBulkBar({id}: {id: string}) {
  const t = useTranslations('ProductTrash'), [count, setCount] = useState(0);
  useEffect(() => {
    const sync = () => setCount(boxes(id).filter(item => item.checked).length);
    sync();
    document.addEventListener('change', sync);
    return () => document.removeEventListener('change', sync);
  }, [id]);
  return <form id={id} action={trashProducts} className="pl-bulk" hidden={!count} aria-live="polite">
    <strong>{t('selected', {count})}</strong>
    <button type="button" className="text-link" onClick={() => {for (const item of boxes(id)) item.checked = false; document.dispatchEvent(new Event('change'));}}>{t('clearSelection')}</button>
    <Submit count={count}/>
  </form>;
}
