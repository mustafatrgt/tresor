'use client';
import {useActionState, useId, useState} from 'react';
import {useTranslations} from 'next-intl';
import {saveDeliveryHours} from '@/app/[locale]/panel/teslimat/actions';
import type {SettingsState} from '@/app/[locale]/panel/ayarlar/actions';
import {formatWindow, maxWindows, type DeliveryWindow} from '@/lib/commerce/delivery-windows';
import {AdminIcon} from './admin-nav';
import {AdminSubmit} from './submit';

const idle: SettingsState = {ok: false, message: ''};
const cutoffs = [0, 30, 60, 90, 120, 180, 240] as const;
type Row = DeliveryWindow & {key: string};

/** Daily delivery windows shown at checkout, and how long before a window same-day orders stop. */
export function DeliveryHours({windows, cutoff: savedCutoff, canEdit}: {windows: DeliveryWindow[]; cutoff: number; canEdit: boolean}) {
  const t = useTranslations('DeliveryHours'), uid = useId();
  const [state, action] = useActionState(saveDeliveryHours, idle);
  const [rows, setRows] = useState<Row[]>(() => windows.map((w, i) => ({...w, key: `${uid}-${i}`})));
  const [cutoff, setCutoff] = useState(savedCutoff);
  const update = (key: string, field: 'start' | 'end', value: string) => setRows(list => list.map(row => row.key === key ? {...row, [field]: value} : row));
  const valid = rows.filter(row => row.start && row.end && row.start < row.end).sort((a, b) => a.start.localeCompare(b.start));

  return <form action={action} className="admin-card settings-card dh-card" aria-labelledby="dh-title">
    <header className="admin-card-head pe-head">
      <div className="pe-head-title"><span className="pe-icon"><AdminIcon name="clock"/></span><div><h2 id="dh-title">{t('title')}</h2><p className="admin-muted">{t('intro')}</p></div></div>
    </header>
    <div className="dh-preview" aria-live="polite">
      <span className="admin-muted">{t('preview')}</span>
      {valid.length ? valid.map(row => <span key={row.key} className="dh-chip"><AdminIcon name="clock"/>{formatWindow(row)}</span>) : <span className="dh-none">{t('none')}</span>}
    </div>
    <fieldset className="dh-rows" disabled={!canEdit}>
      <legend className="sr-only">{t('title')}</legend>
      <ol>{rows.map((row, index) => <li key={row.key}>
        <span className="pay-account-number" aria-hidden="true">{index + 1}</span>
        <label className="admin-field"><span>{t('start')}</span><input type="time" name="windowStart" value={row.start} step={900} required onChange={event => update(row.key, 'start', event.currentTarget.value)}/></label>
        <span className="dh-dash" aria-hidden="true">–</span>
        <label className="admin-field"><span>{t('end')}</span><input type="time" name="windowEnd" value={row.end} step={900} required onChange={event => update(row.key, 'end', event.currentTarget.value)}/></label>
        <button type="button" className="admin-icon-button" aria-label={t('remove', {n: index + 1})} title={t('remove', {n: index + 1})}
          onClick={() => setRows(list => list.filter(item => item.key !== row.key))}><AdminIcon name="trash"/></button>
      </li>)}</ol>
      {rows.length < maxWindows && <button type="button" className="button button-outline pay-add" onClick={() => {
        const last = rows.at(-1);
        setRows(list => [...list, {start: last?.end ?? '12:00', end: '', key: `${uid}-${Date.now()}`}]);
      }}><AdminIcon name="newProduct"/>{t('add')}</button>}
      {!rows.length && <p className="admin-muted dh-empty"><AdminIcon name="alert"/>{t('emptyHint')}</p>}
      <label className="admin-field pay-window">
        <span>{t('cutoff')}</span>
        <select name="cutoff" value={cutoff} onChange={event => setCutoff(Number(event.currentTarget.value))}>
          {[...new Set([...cutoffs, cutoff])].sort((a, b) => a - b).map(value => <option key={value} value={value}>{value ? t('cutoffMinutes', {count: value}) : t('cutoffNone')}</option>)}
        </select>
        <small>{t('cutoffHint')}</small>
      </label>
    </fieldset>
    {canEdit && <div className="dh-actions">
      {state.message && <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>}
      <AdminSubmit label={t('save')} pendingLabel={t('saving')}/>
    </div>}
  </form>;
}
