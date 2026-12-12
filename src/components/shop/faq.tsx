import type {ComponentProps, ReactNode} from 'react';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';
import {FactIcon} from '@/components/fact-icons';
import {InfoSummary} from './info-summary';

export type FaqItem = {id: string; question: string; answer: string};

/** One icon per question topic, so a list can be scanned by subject. Unknown ids get the spark. */
const icons: Record<string, ReactNode> = {
  box: <Icon name="gift"/>, design: <Icon name="flower"/>, order: <Icon name="bag"/>,
  'same-day': <Icon name="clock"/>, areas: <Icon name="pin"/>, pickup: <Icon name="store"/>, flavors: <Icon name="spark"/>,
  allergens: <Icon name="label"/>, storage: <FactIcon name="storage"/>, note: <Icon name="mail"/>, tracking: <Icon name="courier"/>
};

/** Questions as cards with an icon each; the first one starts open. Used on the home, help and product pages. */
export function FaqList({items}: {items: readonly FaqItem[]}) {
  return <div className="faq-list">
    {items.map((item, index) => <details key={item.id} open={index === 0}>
      <InfoSummary className="faq-summary" icon={icons[item.id] ?? <Icon name="spark"/>} title={item.question}/>
      <p>{item.answer}</p>
    </details>)}
  </div>;
}

type Href = ComponentProps<typeof Link>['href'];

/** Heading, a short line and one link on the left (kept in view on wide screens), the questions on the right. */
export function FaqSection({id, eyebrow, title, text, link, items, className}: {
  id: string; eyebrow: string; title: string; text: string;
  link: {href: Href; label: string; icon: 'mail' | 'arrow'};
  items: readonly FaqItem[]; className?: string;
}) {
  return <section className={`section faq-block${className ? ` ${className}` : ''}`} aria-labelledby={id}>
    <div className="faq-block-layout">
      <div className="faq-block-intro">
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
        <Link href={link.href} className="button button-outline faq-contact">
          {link.icon === 'mail' && <Icon name="mail"/>}<span>{link.label}</span><Icon name="arrow"/>
        </Link>
      </div>
      <FaqList items={items}/>
    </div>
  </section>;
}
