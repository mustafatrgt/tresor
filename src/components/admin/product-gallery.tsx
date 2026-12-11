'use client';
import Image from 'next/image';
import {startTransition, useActionState, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';
import {saveGallery, type GalleryState} from '@/app/[locale]/panel/urunler/[id]/actions';
import {AdminIcon} from './admin-nav';

type Item = {key: string; kind: 'keep'; url: string; src: string} | {key: string; kind: 'new'; file: File; src: string};
const MAX = 5, FILE_LIMIT = 10 * 1024 * 1024, TOTAL_LIMIT = 20 * 1024 * 1024, TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const idle: GalleryState = {ok: false, message: ''};

/**
 * The product's photos as tiles that can be dragged into order (mouse anywhere on a tile, touch on its handle, or the
 * arrow buttons from the keyboard), removed, or added by dropping files. Nothing changes until "Save photos".
 */
export function ProductGallery({id, photos, legacy, name}: {id: string; photos: {url: string; src: string}[]; legacy: string[]; name: string}) {
  const t = useTranslations('ProductMedia');
  const initial = (): Item[] => photos.map(photo => ({key: photo.url, kind: 'keep', url: photo.url, src: photo.src}));
  const [items, setItems] = useState<Item[]>(initial), [dragging, setDragging] = useState<string | null>(null);
  // After a save the page sends the new gallery; start again from it.
  const signature = photos.map(photo => photo.url).join('|'), [seen, setSeen] = useState(signature);
  if (seen !== signature) {setSeen(signature); setItems(initial());}
  const [over, setOver] = useState(false), [notice, setNotice] = useState('');
  const [state, action, pending] = useActionState(saveGallery, idle);
  const tiles = useRef(new Map<string, HTMLElement>()), rects = useRef(new Map<string, DOMRect>()), input = useRef<HTMLInputElement>(null);
  const dirty = items.length !== photos.length || items.some((item, i) => item.kind === 'new' || item.url !== photos[i]?.url);

  // Object URLs for new files are released when they leave the gallery or the page closes.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const live = new Set(items.filter(item => item.kind === 'new').map(item => item.src));
    previews.current.forEach(src => {if (!live.has(src)) {URL.revokeObjectURL(src); previews.current.delete(src);}});
  }, [items]);
  useEffect(() => () => previews.current.forEach(src => URL.revokeObjectURL(src)), []);

  // Tiles glide to their new place (FLIP): remember where each was, then animate from there after the reorder.
  const remember = () => tiles.current.forEach((element, key) => rects.current.set(key, element.getBoundingClientRect()));
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    tiles.current.forEach((element, key) => {
      const before = rects.current.get(key), after = element.getBoundingClientRect();
      if (!before || key === dragging) return;
      const dx = before.left - after.left, dy = before.top - after.top;
      if (dx || dy) element.animate([{transform: `translate(${dx}px, ${dy}px)`}, {transform: 'none'}], {duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)'});
    });
    rects.current.clear();
  }, [items, dragging]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    remember();
    setItems(list => {const next = [...list]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;});
  };

  function add(list: FileList | File[]) {
    const files = [...list].filter(file => TYPES.includes(file.type));
    const room = MAX - items.length, taken = files.slice(0, Math.max(room, 0));
    const size = [...items.filter(item => item.kind === 'new').map(item => item.file), ...taken].reduce((sum, file) => sum + file.size, 0);
    if (files.length < list.length) setNotice(t('typeSkipped'));
    else if (taken.length < files.length) setNotice(t('tooMany', {max: MAX}));
    else if (taken.some(file => file.size > FILE_LIMIT) || size > TOTAL_LIMIT) {setNotice(t('limits')); return;}
    else setNotice('');
    if (!taken.length) return;
    remember();
    setItems(current => [...current, ...taken.map(file => {const src = URL.createObjectURL(file); previews.current.add(src); return {key: src, kind: 'new' as const, file, src};})]);
  }

  function save() {
    const form = new FormData(), files: File[] = [];
    form.set('id', id);
    form.set('expected', JSON.stringify(photos.map(photo => photo.url)));
    form.set('order', JSON.stringify(items.map(item => item.kind === 'keep' ? `keep:${item.url}` : `new:${files.push(item.file) - 1}`)));
    files.forEach(file => form.append('images', file));
    startTransition(() => action(form));
  }

  // Pointer dragging: the tile under the pointer swaps into the dragged tile's place as it passes over.
  function down(event: React.PointerEvent<HTMLElement>, key: string) {
    if (pending || event.button !== 0 || (event.target as HTMLElement).closest('button:not(.gallery-handle)')) return;
    if (event.pointerType !== 'mouse' && !(event.target as HTMLElement).closest('.gallery-handle')) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(key);
  }
  function drag(event: React.PointerEvent<HTMLElement>) {
    if (!dragging) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-tile]');
    const to = target ? items.findIndex(item => item.key === target.dataset.tile) : -1;
    if (to >= 0) move(items.findIndex(item => item.key === dragging), to);
  }

  return <div className="gallery">
    {legacy.length > 0 && !photos.length && <div className="gallery-legacy">
      <div className="gallery-legacy-thumbs">{legacy.map(src => <span key={src}><Image src={src} alt="" fill sizes="56px"/></span>)}</div>
      <p>{t('legacy')}</p>
    </div>}
    <ol className="gallery-grid" aria-label={t('title')} data-dragging={dragging ? '' : undefined}>
      {items.map((item, index) => <li key={item.key} data-tile={item.key} data-new={item.kind === 'new' ? '' : undefined} data-active={dragging === item.key ? '' : undefined}
        ref={element => {if (element) tiles.current.set(item.key, element); else tiles.current.delete(item.key);}}
        onPointerDown={event => down(event, item.key)} onPointerMove={drag} onPointerUp={() => setDragging(null)} onPointerCancel={() => setDragging(null)}>
        <div className="gallery-photo">
          <Image src={item.src} alt={index === 0 ? name : ''} fill sizes="(max-width: 700px) 45vw, 180px" unoptimized={item.kind === 'new'} draggable={false}/>
          {index === 0 && <span className="gallery-cover">{t('cover')}</span>}
          {item.kind === 'new' && <span className="gallery-new">{t('new')}</span>}
          <span className="gallery-handle" aria-hidden="true"><AdminIcon name="drag"/></span>
        </div>
        <div className="gallery-tools">
          <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0 || pending} aria-label={t('moveEarlier', {number: index + 1})}><AdminIcon name="chevronLeft"/></button>
          <button type="button" onClick={() => move(index, 0)} disabled={index === 0 || pending} className="gallery-make-cover" aria-label={t('makeCover')} title={t('makeCover')}><AdminIcon name="star"/></button>
          <button type="button" onClick={() => move(index, index + 1)} disabled={index === items.length - 1 || pending} aria-label={t('moveLater', {number: index + 1})}><AdminIcon name="chevronRight"/></button>
          <button type="button" onClick={() => {remember(); setItems(list => list.filter(other => other.key !== item.key));}} disabled={pending} aria-label={t('remove', {number: index + 1})} className="gallery-remove"><AdminIcon name="close"/></button>
        </div>
      </li>)}
      {items.length < MAX && <li className="gallery-drop" data-over={over ? '' : undefined}
        onDragOver={event => {event.preventDefault(); setOver(true);}} onDragLeave={() => setOver(false)}
        onDrop={event => {event.preventDefault(); setOver(false); add(event.dataTransfer.files);}}>
        <button type="button" onClick={() => input.current?.click()} disabled={pending}>
          <AdminIcon name="upload"/><strong>{items.length ? t('addMore') : t('choose')}</strong><small>{t('dropHint', {left: MAX - items.length})}</small>
        </button>
        <input ref={input} type="file" accept={TYPES.join(',')} multiple hidden onChange={event => {if (event.currentTarget.files) add(event.currentTarget.files); event.currentTarget.value = '';}}/>
      </li>}
    </ol>
    <p className="gallery-hint">{t('orderHint')} {t('fileTypes')} · {t('fileSize')}</p>
    {notice && <p className="admin-error" role="alert">{notice}</p>}
    <div className="gallery-actions" data-visible={dirty || state.message ? '' : undefined}>
      {state.message && !dirty ? <p className={state.ok ? 'admin-ok' : 'admin-error'} role={state.ok ? 'status' : 'alert'}>{state.message}</p>
        : state.message && !state.ok ? <p className="admin-error" role="alert">{state.message}</p> : <p className="admin-muted">{t('unsaved')}</p>}
      {dirty && <>
        <button type="button" className="button button-outline" onClick={() => {remember(); setItems(initial()); setNotice('');}} disabled={pending}>{t('discard')}</button>
        <button type="button" className="button" onClick={save} disabled={pending || !items.length}>{pending ? t('saving') : t('save')}</button>
      </>}
    </div>
  </div>;
}
