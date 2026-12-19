import type {ComponentProps} from 'react';
import {getLocale, getTranslations} from 'next-intl/server';
import {Link} from '@/i18n/navigation';
import {FaqList} from './faq';
import {JsonLd} from '@/lib/seo';
import {internalHref} from '@/lib/internal-links';
import type {Block, Inline} from '@/lib/rich-text';
import type {PageContent} from '@/lib/seo-content';

type Href = ComponentProps<typeof Link>['href'];

function InlineText({nodes, locale}: {nodes: Inline[]; locale: string}) {
  return nodes.map((node, index) => {
    if (node.type === 'text') return node.text;
    const children = <InlineText nodes={node.children} locale={locale}/>;
    if (node.type !== 'link') return node.type === 'strong' ? <strong key={index}>{children}</strong> : <em key={index}>{children}</em>;
    const href = internalHref(node.href, locale);
    return href ? <Link key={index} href={href as Href}>{children}</Link> : <span key={index}>{children}</span>;
  });
}

/** Paragraphs, lists and tables from the page copy; links go through the shop's own (language-aware) Link. */
export function RichBlocks({blocks, locale}: {blocks: Block[]; locale: string}) {
  return blocks.map((block, index) => {
    if (block.type === 'p') return <p key={index}><InlineText nodes={block.children} locale={locale}/></p>;
    if (block.type === 'ul') return <ul key={index}>{block.items.map((item, i) => <li key={i}><InlineText nodes={item} locale={locale}/></li>)}</ul>;
    return <div key={index} className="page-content-table"><table>
      <thead><tr>{block.head.map((cell, i) => <th key={i} scope="col"><InlineText nodes={cell} locale={locale}/></th>)}</tr></thead>
      <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, i) => i === 0 ? <th key={i} scope="row"><InlineText nodes={cell} locale={locale}/></th> : <td key={i}><InlineText nodes={cell} locale={locale}/></td>)}</tr>)}</tbody>
    </table></div>;
  });
}

/** Marks the visible questions as an FAQPage for search engines. */
export function FaqJsonLd({items}: {items: PageContent['faq']}) {
  return items.length ? <JsonLd data={{'@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(item => ({'@type': 'Question', name: item.question, acceptedAnswer: {'@type': 'Answer', text: item.answer}}))}}/> : null;
}

/**
 * The text that goes under a category's products: an introduction, the sections (h2) and the questions, which are
 * also marked up as an FAQPage. The page's h1 is in the category banner above the products.
 */
export async function PageContentBlock({content}: {content: PageContent}) {
  const locale = await getLocale(), t = await getTranslations('SeoPages');
  return <section className="page-content" aria-label={content.h1}>
    <div className="page-content-body">
      <span className="page-content-mark" aria-hidden="true">✦</span>
      <div className="page-content-intro"><RichBlocks blocks={content.intro} locale={locale}/></div>
      {content.sections.map((section, index) => <section key={index} className="page-content-section"><h2>{section.title}</h2><RichBlocks blocks={section.blocks} locale={locale}/></section>)}
      {content.closing.length > 0 && <div className="page-content-closing"><RichBlocks blocks={content.closing} locale={locale}/></div>}
    </div>
    {content.faq.length > 0 && <section className="page-content-faq"><h2>{t('faqTitle')}</h2><FaqList items={content.faq.map((item, index) => ({id: `q${index}`, ...item}))}/></section>}
    <FaqJsonLd items={content.faq}/>
  </section>;
}
