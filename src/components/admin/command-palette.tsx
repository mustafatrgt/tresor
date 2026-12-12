'use client';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import {getPathname, useRouter} from '@/i18n/panel-navigation';
import {AdminIcon, type AdminIconName} from './admin-nav';

export type Command = {id: string; group: 'pages' | 'actions' | 'search'; label: string; icon: AdminIconName; href?: string; external?: boolean; run?: 'logout'; words?: string};
const OPEN = 'tresor:command';
/** Folds case and Turkish letters so "siparis" finds "Sipariş". */
const fold = (text: string) => text.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The toolbar button that opens the palette; the shortcut it shows is the one the palette listens for. */
export function CommandTrigger({compact = false}: {compact?: boolean}) {
  const t = useTranslations('AdminShell');
  const open = () => window.dispatchEvent(new Event(OPEN));
  // Phones have no top bar, so the header carries an icon-only trigger instead.
  if (compact) return <button type="button" className="admin-command-compact" onClick={open} aria-haspopup="dialog" aria-label={t('commandOpen')}><AdminIcon name="search"/></button>;
  return <button type="button" className="admin-command-trigger" onClick={open} aria-haspopup="dialog">
    <AdminIcon name="search"/><span>{t('commandOpen')}</span><kbd aria-hidden="true">⌘K</kbd>
  </button>;
}

/**
 * Keyboard-first way around the panel: every page and common action by name, plus order, product and customer lookups
 * built from whatever is typed. Opens with ⌘K / Ctrl+K or "/" and only lists what this person may use.
 */
export function CommandPalette({commands, lookups, logout}: {commands: Command[]; lookups: {orders: boolean; customers: boolean}; logout: () => Promise<void>}) {
  const t = useTranslations('AdminShell'), locale = useLocale(), router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null), list = useRef<HTMLUListElement>(null), mark = useRef<HTMLSpanElement>(null), form = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(''), [active, setActive] = useState(0);

  const results = useMemo(() => {
    const text = query.trim(), tokens = fold(text).split(/\s+/).filter(Boolean);
    const found = commands.filter(c => { const hay = fold(`${c.label} ${c.words ?? ''}`); return tokens.every(token => hay.includes(token)); });
    if (!text) return found;
    const search: Command[] = [];
    if (lookups.orders && /^\d{1,12}$/.test(text)) search.push({id: 'find-order', group: 'search', icon: 'orders', label: t('commandOrder', {number: text}), href: `/panel/siparisler?number=${text}`});
    search.push({id: 'find-products', group: 'search', icon: 'products', label: t('commandProducts', {query: text}), href: `/panel/urunler?q=${encodeURIComponent(text)}`});
    if (lookups.customers) search.push({id: 'find-customers', group: 'search', icon: 'customers', label: t('commandCustomers', {query: text}), href: `/panel/musteriler?q=${encodeURIComponent(text)}`});
    return [...found, ...search];
  }, [commands, lookups, query, t]);
  const index = Math.min(active, Math.max(0, results.length - 1));

  // The highlight is one element that travels to the selected row.
  const place = () => {
    const row = list.current?.querySelector<HTMLElement>('[aria-selected="true"]'), bar = mark.current;
    if (!bar) return;
    if (!row) { bar.style.opacity = '0'; return; }
    bar.style.opacity = '1'; bar.style.transform = `translateY(${row.offsetTop}px)`; bar.style.height = `${row.offsetHeight}px`;
    row.scrollIntoView({block: 'nearest'});
  };
  useLayoutEffect(place, [index, results]);

  useEffect(() => {
    // Rows have no size while the dialog is closed, so the highlight is placed again once it opens.
    const open = () => { if (dialog.current && !dialog.current.open) { dialog.current.showModal(); place(); } };
    const key = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName));
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); if (dialog.current?.open) dialog.current.close(); else open(); }
      else if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); open(); }
    };
    window.addEventListener(OPEN, open);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener(OPEN, open); window.removeEventListener('keydown', key); };
  }, []);

  const run = (command?: Command) => {
    if (!command) return;
    dialog.current?.close();
    if (command.run === 'logout') form.current?.requestSubmit();
    else if (command.external && command.href) window.open(getPathname({href: command.href, locale}), '_blank', 'noopener');
    else if (command.href) router.push(command.href);
  };
  const keys = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setActive((index + (event.key === 'ArrowDown' ? 1 : results.length - 1)) % Math.max(1, results.length)); }
    else if (event.key === 'Home') { event.preventDefault(); setActive(0); }
    else if (event.key === 'End') { event.preventDefault(); setActive(results.length - 1); }
    else if (event.key === 'Enter') { event.preventDefault(); run(results[index]); }
  };
  const titles = {pages: t('commandPages'), actions: t('commandActions'), search: t('commandSearch')};

  return <dialog ref={dialog} className="admin-command" aria-label={t('commandTitle')} onClose={() => { setQuery(''); setActive(0); }}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
    <div className="admin-command-box" onKeyDown={keys}>
      <label className="admin-command-input"><AdminIcon name="search"/>
        <input value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} placeholder={t('commandPlaceholder')} autoFocus autoComplete="off" spellCheck={false} maxLength={80}
          role="combobox" aria-expanded="true" aria-controls="command-list" aria-autocomplete="list" aria-activedescendant={results[index] ? `command-${results[index].id}` : undefined} aria-label={t('commandOpen')}/>
        <kbd aria-hidden="true">esc</kbd>
      </label>
      <div className="admin-command-scroll">
      <span ref={mark} className="admin-command-mark" aria-hidden="true"/>
      <ul ref={list} id="command-list" role="listbox" aria-label={t('commandTitle')} className="admin-command-list">
        {results.map((command, i) => <li key={command.id} id={`command-${command.id}`} role="option" aria-selected={i === index}
          data-first={i === 0 || results[i - 1].group !== command.group ? titles[command.group] : undefined}
          onPointerMove={() => { if (i !== index) setActive(i); }} onClick={() => run(command)}>
          <span className="admin-command-icon"><AdminIcon name={command.icon}/></span><span>{command.label}</span><AdminIcon name={command.external ? 'store' : 'enter'}/>
        </li>)}
      </ul>
      {!results.length && <p className="admin-command-empty" role="status">{t('commandEmpty', {query: query.trim()})}</p>}
      </div>
      <p className="admin-command-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>{t('commandHintMove')}</span><span><kbd>↵</kbd>{t('commandHintOpen')}</span><span><kbd>esc</kbd>{t('commandHintClose')}</span></p>
    </div>
    <form ref={form} action={logout} hidden/>
  </dialog>;
}
