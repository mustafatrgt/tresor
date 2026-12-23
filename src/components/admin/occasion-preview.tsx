'use client';

import Image from 'next/image';
import {useState} from 'react';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import styles from './occasion-preview.module.css';

type Group = {key: string; title: string; lead: string; items: {id: string; title: string; href: ReturnType<typeof import('@/lib/collection-pages').categoryHref>}[]};
type Labels = Record<'desktop' | 'mobile' | 'eyebrow' | 'heading' | 'lead' | 'discover' | 'choose' | 'top', string>;

/** Small original line drawings, rendered as SVG rather than generated category images. */
function Drawing({id}: {id: string}) {
  const motifs: Record<string, React.ReactNode> = {
    'anneler-gunu': <>
      <path d="M60 78V38M60 78 33 49M60 78 87 49M59 77Q38 76 23 61Q42 60 59 77M61 77Q82 76 97 61Q78 60 61 77"/>
      {['translate(60 38)','translate(33 49) rotate(-35)','translate(87 49) rotate(35)'].map(pos => <g key={pos} transform={pos}>
        <path d="M0 0Q-13-1-11-19Q1-15 3-4M0 0Q13-1 11-19Q4-17 0-11M-6-17 0-25 6-17"/>
      </g>)}
      <path d="M60 80C30 59 33 97 60 80C90 59 87 97 60 80M60 80Q59 92 47 101M60 80Q61 92 73 101"/>
    </>,
    'babalar-gunu': <>
      <path d="M25 48H95V60H25ZM30 60V96H90V60M55 48V96M65 48V96M56 43C19 39 31 6 56 40M64 43C101 39 89 6 64 40M55 43Q40 32 37 35M65 43Q80 32 83 35"/>
      <rect x="55" y="38" width="10" height="10" rx="3"/>
    </>,
    'kadinlar-gunu': <>
      <path d="M35 101Q50 64 76 34M76 34Q68 22 88 11Q91 29 76 34"/>
      {[[43,83],[54,63],[67,45]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M0 0Q-20-6-16-27Q1-18 0 0M0 0Q11-13 30-8Q19 7 0 0M0 0l-10-17M0 0l19-5"/>
      </g>)}
    </>,
    'dostluk-gunu': <>{[0,1].map(i => <g key={i} transform={i ? 'translate(120 0) scale(-1 1)' : undefined}>
      <ellipse cx="37" cy="53" rx="18" ry="4"/>
      <path d="M19 53Q20 79 37 79Q54 79 55 53M20 59C3 52 7 75 26 74M14 83Q37 91 60 83M36 42C24 31 47 30 36 18M37 72l-4-5 4-5 4 5Z"/>
    </g>)}</>,
    'buyuklerimize-ozel': <>
      <path d="M60 62C14 30 47 12 60 31C73 12 106 30 60 62Z"/>
      {[0,1].map(i => <g key={i} transform={i ? 'translate(120 0) scale(-1 1)' : undefined}>
        <path d="M35 100V91L17 69V40C17 34 24 34 25 41L28 60M39 76 28 62C25 57 31 53 35 57L52 73Q56 77 56 84V100ZM35 93H56"/>
      </g>)}
    </>,
    'sevgiliye-ozel': <path d="M60 70C-8 23 46 1 60 28C74 1 128 23 60 70ZM37 35Q37 26 45 25M60 70l-4 6h8ZM60 76C80 88 44 90 56 105M19 49l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM95 66v10M90 71h10"/>
  };
  return <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{motifs[id]}</svg>;
}

export function OccasionPreview({groups, labels, storefront = false}: {storefront?: boolean; groups: Group[]; labels: Labels}) {
  const [mobile, setMobile] = useState(false);
  const Heading = storefront ? "h1" : "h2";
  return <div className={styles.workspace}>
    {!storefront && <div className={styles.toolbar} role="group" aria-label={labels.choose}>
      <button type="button" aria-pressed={!mobile} onClick={() => setMobile(false)}>{labels.desktop}</button>
      <button type="button" aria-pressed={mobile} onClick={() => setMobile(true)}>{labels.mobile}</button>
    </div>}
    <div className={styles.viewport} data-mobile={mobile || undefined}>
      <div className={styles.canvas}>
        {!storefront && <header className={styles.brand}><Image src="/images/logo.svg" alt="Trésor — L’art d’offrir" width={700} height={215} className={styles.logo}/></header>}
        <div className={styles.intro}><span>{labels.eyebrow}</span><Heading>{labels.heading}</Heading><p>{labels.lead}</p></div>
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
