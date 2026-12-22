'use client';

import {useState} from 'react';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import styles from './occasion-preview.module.css';

type Group = {key: string; title: string; lead: string; items: {id: string; title: string; href: ReturnType<typeof import('@/lib/collection-pages').categoryHref>}[]};
type Labels = Record<'desktop' | 'mobile' | 'eyebrow' | 'heading' | 'lead' | 'discover' | 'choose' | 'top', string>;

/** Small original line drawings, rendered as SVG rather than generated category images. */
function Drawing({id}: {id: string}) {
  const art = id === 'anneler-gunu' ? <><path d="M57 91 43 57M60 91V45M63 91l18-36M48 70c-15 0-19-12-19-12 13-1 19 12 19 12ZM70 72c15-2 20-14 20-14-14 0-20 14-20 14Z"/>{[[41,45],[60,30],[83,43]].map(([x,y]) => <g key={x}><path d={`M${x} ${y+9}c-16-3-16-17-7-14 0-12 14-12 14 0 9-3 9 11-7 14Z`}/></g>)}<path d="M51 85q9-5 18 0M60 85c-16-12-22 3-1 2-7 8-10 13-10 13M60 85c16-12 22 3 1 2 7 8 10 13 10 13"/></> : id === 'dostluk-gunu' ? <><path d="M22 55h31v11c0 21-31 21-31 0ZM53 59c20-5 19 20 0 13M15 87h47M72 55h26v11c0 20-26 20-26 0ZM98 59c17-5 16 19 0 13M68 87h37M32 43c-10-10 10-12 0-23M45 43c-10-10 10-12 0-23M82 43c-10-10 10-12 0-23"/></> : id === 'sevgiliye-ozel' ? <><path d="M60 70S23 48 30 28c5-15 24-13 30-1 6-12 25-14 30 1 7 20-30 42-30 42ZM60 70c-12 9 12 18 0 31M60 72c-23-15-27 8-1 2M60 72c23-15 27 8 1 2"/></> : id === 'kadinlar-gunu' ? <><path d="M45 99c2-31 22-49 32-78M53 70c-22-1-24-21-24-21 20 0 24 21 24 21ZM63 51c-16-8-13-26-13-26 17 5 13 26 13 26ZM60 59c22 0 32-19 32-19-23-2-32 19-32 19ZM47 84c23 3 33-13 33-13-23-6-33 13-33 13ZM76 26c-5-14 6-23 6-23 9 12-6 23-6 23Z"/></> : id === 'buyuklerimize-ozel' ? <><path d="M60 65s-23-14-23-26c0-14 17-17 23-6 6-11 23-8 23 6 0 12-23 26-23 26ZM12 88l21-18c4-4 10-2 15 0l12 5c7 4 4 12-3 10l-15-4M60 88l20-4 24-20c7-6 13 1 8 7L89 96l-29 8-30-5M25 77l-8-10M108 88l-21-18"/></> : <><path d="M29 47h62v48H29ZM24 35h72v13H24ZM60 35v60M60 35C29 36 27 12 40 15c10 2 20 20 20 20ZM60 35c31 1 33-23 20-20-10 2-20 20-20 20Z"/><path d="M40 103h40"/></>;
  return <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>;
}

export function OccasionPreview({groups, labels}: {groups: Group[]; labels: Labels}) {
  const [mobile, setMobile] = useState(false);
  return <div className={styles.workspace}>
    <div className={styles.toolbar} role="group" aria-label={labels.choose}>
      <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>{labels.desktop}</button>
      <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>{labels.mobile}</button>
    </div>
    <div className={styles.viewport} data-mobile={mobile || undefined}>
      <div className={styles.canvas}>
        <header className={styles.brand}><span>TRÉSOR</span><small>L’ART D’OFFRIR</small></header>
        <div className={styles.intro}><span>{labels.eyebrow}</span><h2>{labels.heading}</h2><p>{labels.lead}</p></div>
        <nav className={styles.index} aria-label={labels.choose}>{groups.map(group => <a key={group.key} href={`#preview-${group.key}`}>{group.title}</a>)}</nav>
        {groups.map((group, index) => <section key={group.key} id={`preview-${group.key}`} className={styles.section}>
          <header className={styles.sectionHead}><span aria-hidden="true">0{index + 1}</span><div><h3>{group.title}</h3><p>{group.lead}</p></div></header>
          <ul className={index === 0 ? styles.cards : styles.links}>{group.items.map(item => <li key={item.id}>
            <Link href={item.href} className={index === 0 ? styles.card : styles.dayLink}>
              {index === 0 && <Drawing id={item.id}/>}
              <span className={styles.name}>{item.title}</span>
              <span className={styles.cta}>{index === 0 && labels.discover}<Icon name="arrow"/></span>
            </Link>
          </li>)}</ul>
        </section>)}
        <a className={styles.back} href="#main">{labels.top} ↑</a>
      </div>
    </div>
  </div>;
}
