'use client';
import Image from 'next/image';
import {startTransition, useActionState, useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {saveFlavors, type FlavorState} from '@/app/[locale]/panel/urunler/[id]/actions';
import {FLAVOR_NAME_LIMIT, FLAVOR_NOTE_LIMIT, MAX_FLAVORS, type ProductFlavor} from '@/lib/commerce/product-flavors';
import {allergens, type Allergen} from '@/lib/commerce/product-facts';
import {FactIcon} from '@/components/fact-icons';
import {AdminIcon} from './admin-nav';

type Photo = {kind: 'keep'; url: string; src: string} | {kind: 'new'; file: File; src: string} | null;
type Row = {key: string; tr: string; en: string; noteTr: string; noteEn: string; allergens: Allergen[]; photo: Photo};
const FILE_LIMIT = 10 * 1024 * 1024, TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const idle: FlavorState = {ok: false, message: ''};
// Keys for rows added in the editor; saved rows are keyed by position so server and browser agree.
let counter = 0;
const nextKey = () => `new-${++counter}`;

/**
 * The flavours in a box, each with a round photo and its Turkish and English name, as the shop shows them under
 * the description. Rows can be added, reordered with the arrows and removed; a photo is chosen by clicking its
 * circle. Nothing changes until "Save flavours".
 */
export function ProductFlavors({id, flavors}: {id: string; flavors: (ProductFlavor & {src: string | null})[]}) {
  const t = useTranslations('ProductFlavors'), al = useTranslations('Allergens');
  const initial = (): Row[] => flavors.map((flavor, index) => ({key: `saved-${index}`, tr: flavor.name.tr, en: flavor.name.en, noteTr: flavor.note.tr, noteEn: flavor.note.en, allergens: flavor.allergens,
    photo: flavor.image && flavor.src ? {kind: 'keep', url: flavor.image, src: flavor.src} : null}));
  const [rows, setRows] = useState<Row[]>(initial);
  // After a save the page sends the new list; start again from it.
  const signature = JSON.stringify(flavors.map(({name, note, allergens, image}) => ({name, note, allergens, image}))), [seen, setSeen] = useState(signature);
  if (seen !== signature) {setSeen(signature); setRows(initial());}
  const [notice, setNotice] = useState(''), [state, action, pending] = useActionState(saveFlavors, idle);
  const picker = useRef<HTMLInputElement>(null), target = useRef<string | null>(null);
  const dirty = rows.length !== flavors.length || rows.some((row, i) => {
    const before = flavors[i];
    return !before || row.tr !== before.name.tr || row.en !== before.name.en || row.noteTr !== before.note.tr || row.noteEn !== before.note.en || row.allergens.join() !== before.allergens.join() || (row.photo?.kind === 'new') || (row.photo ? row.photo.kind === 'keep' && row.photo.url !== before.image : before.image !== null);
  });

  // Object URLs for new photos are released when they leave the list or the page closes.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const live = new Set(rows.flatMap(row => row.photo?.kind === 'new' ? [row.photo.src] : []));
    previews.current.forEach(src => {if (!live.has(src)) {URL.revokeObjectURL(src); previews.current.delete(src);}});
  }, [rows]);
  useEffect(() => () => previews.current.forEach(src => URL.revokeObjectURL(src)), []);

  const update = (key: string, change: Partial<Row>) => setRows(list => list.map(row => row.key === key ? {...row, ...change} : row));
  const move = (from: number, to: number) => {if (to < 0 || to >= rows.length) return; setRows(list => {const next = [...list]; const [row] = next.splice(from, 1); next.splice(to, 0, row); return next;});};
  function choose(key: string) {target.current = key; picker.current?.click();}
  function picked(list: FileList | null) {
    const file = list?.[0], key = target.current;
    if (!file || !key) return;
    if (!TYPES.includes(file.type)) {setNotice(t('typeSkipped')); return;}
    if (file.size > FILE_LIMIT) {setNotice(t('limits')); return;}
    setNotice('');
    const src = URL.createObjectURL(file); previews.current.add(src);
    update(key, {photo: {kind: 'new', file, src}});
  }
  function add() {
    if (rows.length >= MAX_FLAVORS) return;
    const key = nextKey();
    setRows(list => [...list, {key, tr: '', en: '', noteTr: '', noteEn: '', allergens: [], photo: null}]);
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[data-flavor="${key}"]`)?.focus());
  }
  function save() {
    if (rows.some(row => !row.tr.trim())) {setNotice(t('nameRequired')); return;}
    setNotice('');
    const form = new FormData(), files: File[] = [];
    form.set('id', id);
    form.set('expected', JSON.stringify(flavors.map(({name, note, allergens, image}) => ({name, note, allergens, image}))));
    form.set('items', JSON.stringify(rows.map(row => ({tr: row.tr, en: row.en, noteTr: row.noteTr, noteEn: row.noteEn, allergens: row.allergens,
      image: !row.photo ? 'none' : row.photo.kind === 'keep' ? `keep:${row.photo.url}` : `new:${files.push(row.photo.file) - 1}`}))));
    files.forEach(file => form.append('images', file));
    startTransition(() => action(form));
  }

  return <div className="flavor-editor" onKeyDown={event => {if (event.key === 'Enter' && (event.target as HTMLElement).tagName === 'INPUT') event.preventDefault();}}>
    {rows.length ? <ol className="flavor-editor-list">
      {rows.map((row, index) => <li key={row.key} className="flavor-editor-row">
        <button type="button" className="flavor-editor-photo" onClick={() => choose(row.key)} disabled={pending}
          aria-label={row.photo ? t('changePhoto', {name: row.tr || index + 1}) : t('choosePhoto', {name: row.tr || index + 1})}>
          {row.photo ? <Image src={row.photo.src} alt="" fill sizes="64px" unoptimized={row.photo.kind === 'new'}/> : <AdminIcon name="photo"/>}
          <span className="flavor-editor-photo-hint" aria-hidden="true"><AdminIcon name="upload"/></span>
        </button>
        <div className="flavor-editor-names">
          <label className="admin-field"><span>{t('nameTr')}</span><input data-flavor={row.key} value={row.tr} maxLength={FLAVOR_NAME_LIMIT} onChange={event => update(row.key, {tr: event.currentTarget.value})} placeholder={t('nameTrPlaceholder')} disabled={pending}/></label>
          <label className="admin-field"><span>{t('nameEn')}</span><input value={row.en} maxLength={FLAVOR_NAME_LIMIT} onChange={event => update(row.key, {en: event.currentTarget.value})} placeholder={t('nameEnPlaceholder')} disabled={pending}/></label>
          <label className="admin-field"><span>{t('noteTr')}</span><textarea rows={2} value={row.noteTr} maxLength={FLAVOR_NOTE_LIMIT} onChange={event => update(row.key, {noteTr: event.currentTarget.value})} placeholder={t('noteTrPlaceholder')} disabled={pending}/></label>
          <label className="admin-field"><span>{t('noteEn')}</span><textarea rows={2} value={row.noteEn} maxLength={FLAVOR_NOTE_LIMIT} onChange={event => update(row.key, {noteEn: event.currentTarget.value})} placeholder={t('noteEnPlaceholder')} disabled={pending}/></label>
          <fieldset className="flavor-editor-allergens" disabled={pending}>
            <legend>{t('allergens')}</legend>
            {allergens.map(allergen => <label key={allergen} className="flavor-allergen-chip">
              <input type="checkbox" checked={row.allergens.includes(allergen)}
                onChange={event => {const on = event.currentTarget.checked; update(row.key, {allergens: allergens.filter(a => a === allergen ? on : row.allergens.includes(a))});}}/>
              <span><FactIcon name={allergen}/>{al(`${allergen}.name`)}</span>
            </label>)}
          </fieldset>
        </div>
        <div className="flavor-editor-tools">
          <button type="button" className="admin-icon-button flavor-up" onClick={() => move(index, index - 1)} disabled={index === 0 || pending} aria-label={t('moveUp', {number: index + 1})}><AdminIcon name="chevron"/></button>
          <button type="button" className="admin-icon-button" onClick={() => move(index, index + 1)} disabled={index === rows.length - 1 || pending} aria-label={t('moveDown', {number: index + 1})}><AdminIcon name="chevron"/></button>
          {row.photo && <button type="button" className="admin-icon-button" onClick={() => update(row.key, {photo: null})} disabled={pending} aria-label={t('removePhoto', {number: index + 1})} title={t('removePhoto', {number: index + 1})}><AdminIcon name="photo"/></button>}
          <button type="button" className="admin-icon-button flavor-remove" onClick={() => setRows(list => list.filter(other => other.key !== row.key))} disabled={pending} aria-label={t('remove', {number: index + 1})} title={t('remove', {number: index + 1})}><AdminIcon name="trash"/></button>
        </div>
      </li>)}
    </ol> : <p className="flavor-editor-empty admin-muted">{t('empty')}</p>}
    <input ref={picker} type="file" accept={TYPES.join(',')} hidden onChange={event => {picked(event.currentTarget.files); event.currentTarget.value = '';}}/>
    <div className="flavor-editor-add">
      <button type="button" className="button button-outline" onClick={add} disabled={pending || rows.length >= MAX_FLAVORS}><AdminIcon name="plus"/>{t('add')}</button>
      <small className="admin-muted">{t('hint', {max: MAX_FLAVORS})}</small>
    </div>
    {notice && <p className="admin-error" role="alert">{notice}</p>}
    <div className="gallery-actions" data-visible={dirty || state.message ? '' : undefined}>
      {state.message && !dirty ? <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>
        : state.message && !state.ok ? <p className="admin-error" role="alert">{state.message}</p> : <p className="admin-muted">{t('unsaved')}</p>}
      {dirty && <>
        <button type="button" className="button button-outline" onClick={() => {setRows(initial()); setNotice('');}} disabled={pending}>{t('discard')}</button>
        <button type="button" className="button" onClick={save} disabled={pending}>{pending ? t('saving') : t('save')}</button>
      </>}
    </div>
  </div>;
}
