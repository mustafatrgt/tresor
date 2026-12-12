'use client';
import {useEffect, useRef, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {usePathname} from '@/i18n/panel-navigation';

/**
 * Answers a click in the panel at once, before the server does: the clicked link or search form is marked
 * `data-pending` (CSS shows it as chosen) and a thin bar runs along the top until the new page is in.
 */
export function NavProgress() {
  const url = `${usePathname()}?${useSearchParams().toString()}`;
  // The address a navigation started from; once the address changes, that navigation has landed.
  const [from, setFrom] = useState<{url: string; id: number} | null>(null);
  const here = useRef(url), marked = useRef<Element | null>(null);
  const loading = from !== null && from.url === url;

  useEffect(() => {here.current = url;}, [url]);

  useEffect(() => {
    const start = (element: Element) => {
      marked.current?.removeAttribute('data-pending');
      element.setAttribute('data-pending', '');
      marked.current = element;
      const mine = {url: here.current, id: Date.now()};
      setFrom(mine);
      // A navigation that never lands (offline, blocked) must not leave the bar running.
      window.setTimeout(() => setFrom(current => current === mine ? null : current), 12000);
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || !link.closest('.admin-app')) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const next = new URL(link.href, location.href);
      if (next.origin !== location.origin || (next.pathname === location.pathname && next.search === location.search)) return;
      start(link);
    };
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.closest('.admin-app') || form.getAttribute('role') !== 'search') return;
      // Searching again for the same thing does not navigate, so there is nothing to wait for.
      const query = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      if (query !== location.search.replace(/^\?/, '')) start(form);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    return () => {document.removeEventListener('click', onClick); document.removeEventListener('submit', onSubmit);};
  }, []);

  // Let go of the clicked element once its page is in (or the wait was given up).
  useEffect(() => {
    if (!loading) {marked.current?.removeAttribute('data-pending'); marked.current = null;}
  }, [loading]);

  return <div className="admin-progress" data-state={loading ? 'loading' : from ? 'done' : 'idle'} aria-hidden="true"/>;
}
