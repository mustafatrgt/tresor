import type {ReactNode} from 'react';
import type {LegalBlock} from '@/lib/legal-pages';

export type LegalTextValues = Record<string, string>;

/**
 * A legal text with its `{name}` values filled in. Values still missing (placeholders in square brackets) are marked,
 * so they stand out on screen and on paper until the owner completes them.
 */
export function LegalText({text, values}: {text: string; values: LegalTextValues}): ReactNode {
  return text.split(/(\{\w+\})/g).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    const value = name ? values[name] : undefined;
    if (value === undefined) return part;
    return value.startsWith('[') ? <mark key={index} className="legal-placeholder">{value}</mark> : value;
  });
}

/** Paragraphs and bulleted lists of a section. */
export function LegalBlocks({blocks, values}: {blocks: LegalBlock[]; values: LegalTextValues}) {
  return blocks.map((block, index) => typeof block === 'string'
    ? <p key={index}><LegalText text={block} values={values}/></p>
    : <ul key={index}>{block.map((line, i) => <li key={i}><LegalText text={line} values={values}/></li>)}</ul>);
}
