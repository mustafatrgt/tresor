import type {ComponentProps} from 'react';
import {Link} from '@/i18n/navigation';
import {Icon} from '@/components/ui';

type Href = ComponentProps<typeof Link>['href'];
export type Crumb = {label: string; href?: Href};

/** Where the page sits in the shop: a home icon, linked steps and the current page, which never links to itself. */
export function Breadcrumbs({items, label, className}: {items: Crumb[]; label: string; className?: string}) {
  return <nav className={className ? `breadcrumbs ${className}` : 'breadcrumbs'} aria-label={label}>
    <ol>
      {items.map((item, index) => {
        const last = index === items.length - 1, home = index === 0;
        const content = home ? <><Icon name="home"/><span className="breadcrumb-home-label">{item.label}</span></> : item.label;
        return <li key={index} className={home ? 'breadcrumb-home' : undefined}>
          {last || !item.href ? <span aria-current={last ? 'page' : undefined}>{content}</span> : <Link href={item.href}>{content}</Link>}
          {!last && <Icon name="chevron" className="breadcrumb-separator"/>}
        </li>;
      })}
    </ol>
  </nav>;
}
