'use client';
import {useEffect} from 'react';

/**
 * A soft light follows the pointer across cards. One listener for the whole panel writes the pointer position onto the
 * card under it; the stylesheet does the rest. Skipped on touch devices and when motion is reduced.
 */
export function AdminEffects() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0, last: HTMLElement | null = null;
    const clear = () => { last?.style.removeProperty('--mx'); last?.style.removeProperty('--my'); last = null; };
    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const card = event.target instanceof Element ? event.target.closest<HTMLElement>('.admin-app :is(.admin-card, .admin-tiles, .admin-products, .team-role-card, .admin-hero)') : null;
        if (last && last !== card) clear();
        if (!card) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${Math.round(event.clientX - box.left)}px`);
        card.style.setProperty('--my', `${Math.round(event.clientY - box.top)}px`);
        last = card;
      });
    };
    document.addEventListener('pointermove', move, {passive: true});
    document.documentElement.addEventListener('pointerleave', clear);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', clear); };
  }, []);
  return null;
}
