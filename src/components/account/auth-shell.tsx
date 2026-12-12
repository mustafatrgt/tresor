import type {ReactNode} from 'react';
import {Icon} from '@/components/ui';

type Perk = {icon: 'clock' | 'pin' | 'gift' | 'lock' | 'mail' | 'heart'; text: string};

/**
 * Giriş, kayıt ve parola sayfalarının ortak iskeleti: solda kemerli bordo "vitrin" (başlık, kısa açıklama,
 * üyeliğin getirdikleri), sağda form kartı. Telefonda vitrin sığ bir kemere dönüşür ve formun üstünde kalır.
 */
export function AuthShell({eyebrow, title, lead, perks, footnote, children}: {eyebrow: string; title: string; lead: string; perks?: Perk[]; footnote?: string; children: ReactNode}) {
  return <main id="main" className="container page-section auth-page">
    <section className="auth-salon" aria-labelledby="auth-title">
      <span className="auth-salon-mark" aria-hidden="true">✦</span>
      <span className="eyebrow">{eyebrow}</span>
      <h1 id="auth-title">{title}</h1>
      <p className="auth-salon-lead">{lead}</p>
      {perks?.length ? <ul className="auth-perks">{perks.map(perk => <li key={perk.text}><span aria-hidden="true"><Icon name={perk.icon}/></span>{perk.text}</li>)}</ul> : null}
      {footnote && <p className="auth-salon-note">{footnote}</p>}
    </section>
    <div className="auth-card">{children}</div>
  </main>;
}
