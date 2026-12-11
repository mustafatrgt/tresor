'use client';
import {useMemo, useRef, useState, useTransition} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {setDeliveryAreas, type DeliveryChange} from '@/app/[locale]/panel/actions';
import {AdminIcon} from './admin-nav';

export type DeliveryArea = {id: string; city: string; district: string; neighborhood: string; active: boolean};
type Filter = 'all' | 'open' | 'closed';
type Notice = {ok: boolean; text: string; undo?: {change: DeliveryChange; ids: string[]; before: boolean[]}};

const fold = (value: string, locale: string) => value.toLocaleLowerCase(locale).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

/**
 * Delivery coverage editor. A district switch opens or closes all of its neighbourhoods at once;
 * expanding a district lets single neighbourhoods be switched. Every change is saved straight away
 * and the last one can be undone from the status line.
 */
export function DeliveryAreas({areas: initial, canEdit}: {areas: DeliveryArea[]; canEdit: boolean}) {
  const t = useTranslations('DeliveryAdmin'), locale = useLocale();
  const [areas, setAreas] = useState(initial);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);
  const [, startTransition] = useTransition();
  const notices = useRef(0);

  const districts = useMemo(() => {
    const map = new Map<string, {key: string; city: string; district: string; rows: DeliveryArea[]}>();
    for (const area of areas) {
      const key = `${area.city}|${area.district}`;
      if (!map.has(key)) map.set(key, {key, city: area.city, district: area.district, rows: []});
      map.get(key)!.rows.push(area);
    }
    const collator = new Intl.Collator(locale);
    return [...map.values()].map(d => ({...d, rows: d.rows.sort((a, b) => collator.compare(a.neighborhood, b.neighborhood)), on: d.rows.filter(r => r.active).length}))
      .sort((a, b) => (b.on > 0 ? 1 : 0) - (a.on > 0 ? 1 : 0) || collator.compare(a.city, b.city) || collator.compare(a.district, b.district));
  }, [areas, locale]);

  const needle = fold(query.trim(), locale);
  const shown = districts.map(d => {
    const districtHit = !needle || fold(d.district, locale).includes(needle);
    const rows = districtHit ? d.rows : d.rows.filter(r => fold(r.neighborhood, locale).includes(needle));
    return {...d, visibleRows: rows, matchedRows: districtHit ? 0 : rows.length};
  }).filter(d => (d.visibleRows.length > 0) && (filter === 'all' || (filter === 'open' ? d.on > 0 : d.on === 0)));

  const totalOn = areas.filter(a => a.active).length, districtsOn = districts.filter(d => d.on > 0).length;
  const cities = [...new Set(districts.map(d => d.city))];

  function apply(change: DeliveryChange, label: string, undoable = true) {
    const ids = change.ids ?? areas.filter(a => a.city === change.city && a.district === change.district).map(a => a.id);
    const before = ids.map(id => areas.find(a => a.id === id)!.active);
    const key = `${change.city}|${change.district}`, idSet = new Set(ids), ticket = ++notices.current;
    setAreas(list => list.map(a => idSet.has(a.id) ? {...a, active: change.active} : a));
    setBusy(set => new Set(set).add(key));
    startTransition(async () => {
      const result = await setDeliveryAreas(change).catch(() => ({ok: false, count: 0}));
      setBusy(set => {const next = new Set(set); next.delete(key); return next;});
      if (!result.ok) {
        setAreas(list => list.map(a => idSet.has(a.id) ? {...a, active: before[ids.indexOf(a.id)]} : a));
        if (ticket === notices.current) setNotice({ok: false, text: t('saveFailed')});
        return;
      }
      if (ticket === notices.current) setNotice({ok: true, text: label, undo: undoable ? {change, ids, before} : undefined});
    });
  }

  function undo(last: NonNullable<Notice['undo']>) {
    const toOn = last.ids.filter((_, i) => last.before[i]), toOff = last.ids.filter((_, i) => !last.before[i]);
    const base = {city: last.change.city, district: last.change.district};
    if (toOn.length) apply({...base, ids: toOn, active: true}, t('undone'), false);
    if (toOff.length) apply({...base, ids: toOff, active: false}, t('undone'), false);
  }

  const toggleOpen = (key: string) => setOpen(set => {const next = new Set(set); if (next.has(key)) next.delete(key); else next.add(key); return next;});
  const filters: [Filter, number][] = [['all', districts.length], ['open', districtsOn], ['closed', districts.length - districtsOn]];

  return <div className="dz">
    <dl className="admin-tiles dz-tiles">
      <div><dt>{t('tileDistricts')}</dt><dd><strong>{districtsOn}</strong><small>/ {districts.length}</small></dd></div>
      <div><dt>{t('tileNeighborhoods')}</dt><dd><strong>{totalOn}</strong><small>/ {areas.length}</small></dd>
        <span className="admin-meter" aria-hidden="true"><span style={{width: `${areas.length ? (totalOn / areas.length) * 100 : 0}%`}}/></span></div>
      <div><dt>{t('tileCities')}</dt><dd><strong className="dz-cities">{cities.join(', ')}</strong></dd></div>
    </dl>

    <div className="admin-toolbar">
      <div className="admin-segments" role="group" aria-label={t('filterLabel')}>
        {filters.map(([value, count]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{t(`filter.${value}`)}<span>{count}</span></button>)}
      </div>
      <label className="admin-search dz-search">
        <AdminIcon name="search"/>
        <span className="sr-only">{t('searchLabel')}</span>
        <input type="search" value={query} onChange={e => setQuery(e.currentTarget.value)} placeholder={t('searchPlaceholder')} maxLength={60}/>
      </label>
    </div>

    {!canEdit && <p className="admin-note">{t('readOnly')}</p>}

    <section className="admin-card admin-card-flush dz-card" aria-label={t('title')}>
      {shown.length ? <ul className="dz-list">{shown.map((d, i) => {
        const all = d.rows.length, state = d.on === all ? 'on' : d.on === 0 ? 'off' : 'some';
        // While a search matches neighbourhoods the district opens by itself; the chevron then folds it away.
        const expanded = d.matchedRows > 0 ? !open.has(d.key) : open.has(d.key), panelId = `dz-${i}`, saving = busy.has(d.key);
        return <li key={d.key} className="dz-district" data-state={state} data-open={expanded || undefined}>
          <div className="dz-row">
            <button type="button" className="dz-expand" aria-expanded={expanded} aria-controls={panelId} onClick={() => toggleOpen(d.key)}>
              <span className="dz-pin" aria-hidden="true"><AdminIcon name="delivery"/></span>
              <span className="dz-name">
                <strong>{d.district}</strong>
                <small>{d.city} · {d.matchedRows ? t('matches', {count: d.matchedRows}) : t('neighborhoods', {count: all})}</small>
              </span>
            </button>
            <div className="dz-coverage">
              <span className="dz-count"><b>{d.on}</b> / {all}</span>
              <span className="admin-meter" aria-hidden="true"><span style={{width: `${(d.on / all) * 100}%`}}/></span>
            </div>
            <span className={`admin-badge dz-badge dz-badge-${state}`}>{t(`state.${state}`)}</span>
            <label className="dz-switch" data-busy={saving || undefined}>
              <span className="sr-only">{t('districtSwitch', {district: d.district})}</span>
              <input type="checkbox" role="switch" checked={state === 'on'} aria-checked={state === 'some' ? 'mixed' : state === 'on'} disabled={!canEdit}
                ref={el => {if (el) el.indeterminate = state === 'some';}}
                onChange={() => {const active = state !== 'on'; apply({city: d.city, district: d.district, active}, t(active ? 'districtOpened' : 'districtClosed', {district: d.district, count: all}));}}/>
              <span className="dz-track" aria-hidden="true"/>
            </label>
            <button type="button" className="dz-chevron" aria-label={t(expanded ? 'collapse' : 'expand', {district: d.district})} aria-expanded={expanded} aria-controls={panelId} onClick={() => toggleOpen(d.key)}>
              <AdminIcon name="chevron"/>
            </button>
          </div>
          {expanded && <div id={panelId} className="dz-panel">
            <div className="dz-panel-head">
              <p>{t('panelHint')}</p>
              {canEdit && <div className="dz-bulk">
                <button type="button" className="admin-ghost-button" disabled={d.on === all} onClick={() => apply({city: d.city, district: d.district, active: true}, t('districtOpened', {district: d.district, count: all}))}>{t('openAll')}</button>
                <button type="button" className="admin-ghost-button" disabled={d.on === 0} onClick={() => apply({city: d.city, district: d.district, active: false}, t('districtClosed', {district: d.district, count: all}))}>{t('closeAll')}</button>
              </div>}
            </div>
            <ul className="dz-hoods">{d.visibleRows.map(r => <li key={r.id}>
              <button type="button" className="dz-hood" aria-pressed={r.active} disabled={!canEdit}
                onClick={() => apply({city: r.city, district: r.district, ids: [r.id], active: !r.active}, t(r.active ? 'hoodClosed' : 'hoodOpened', {name: r.neighborhood}))}>
                <span className="dz-hood-mark" aria-hidden="true">{r.active && <AdminIcon name="check"/>}</span>
                <span>{r.neighborhood}</span>
              </button>
            </li>)}</ul>
          </div>}
        </li>;
      })}</ul> : <div className="admin-empty-state"><AdminIcon name="delivery"/><p>{t('noResults')}</p></div>}
    </section>

    <div className="dz-status" role="status" aria-live="polite">
      {notice && <p className={notice.ok ? 'dz-toast' : 'dz-toast dz-toast-error'}>
        <AdminIcon name={notice.ok ? 'check' : 'alert'}/>
        <span>{notice.text}</span>
        {notice.undo && <button type="button" onClick={() => {const last = notice.undo!; setNotice(null); undo(last);}}>{t('undo')}</button>}
        <button type="button" className="dz-toast-close" aria-label={t('dismiss')} onClick={() => setNotice(null)}><AdminIcon name="close"/></button>
      </p>}
    </div>
  </div>;
}
