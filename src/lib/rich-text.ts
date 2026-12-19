/**
 * The small text format used for long-form page copy in messages/*.json (category texts, guides):
 *
 * - paragraphs are separated by a blank line;
 * - lines starting with "- " form a list, lines starting with "|" a table (the first row is the header,
 *   a |---| row under it is skipped);
 * - **bold**, *italic* and [link text](/turkish/path) inside a line;
 * - {name} is replaced by a value the page supplies (e.g. {discount});
 * - [[if:a,b]] … [[/if]] keeps its text only when every named condition holds (a product on sale, a feature
 *   switched on). A section or question whose text ends up empty is left out.
 *
 * Only parsing lives here, free of React and of the shop, so the mobile app can read the same copy.
 */
export type Inline =
  | {type: 'text'; text: string}
  | {type: 'strong' | 'em'; children: Inline[]}
  | {type: 'link'; href: string; children: Inline[]};
export type Block =
  | {type: 'p'; children: Inline[]}
  | {type: 'ul'; items: Inline[][]}
  | {type: 'table'; head: Inline[][]; rows: Inline[][][]};

const condition = /\[\[if:([\w,-]+)\]\]([\s\S]*?)\[\[\/if\]\]/g;

/** Applies the [[if:…]] blocks and {placeholders}, then tidies the spaces and blank lines a removed block leaves. */
export function resolveText(text: string, has: (key: string) => boolean, values: Record<string, string> = {}) {
  // A removed block leaves a marker, so that a line it emptied disappears whole instead of splitting a list.
  const removed = '\u0000';
  return text
    .replace(condition, (_, keys: string, inner: string) => keys.split(',').every(key => has(key.trim())) ? inner : removed)
    .replace(/\{(\w+)\}/g, (match, name: string) => values[name] ?? match)
    .split('\n').filter(line => line.replaceAll(removed, '').trim() !== '' || !line.includes(removed))
    .map(line => line.replaceAll(removed, '').replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1').trim())
    .filter((line, index, lines) => line !== '-' && !(line === '' && lines[index - 1] === ''))
    .join('\n').trim();
}

const inlinePattern = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseInline(text: string): Inline[] {
  const result: Inline[] = [];
  let last = 0;
  for (const match of text.matchAll(inlinePattern)) {
    const index = match.index ?? 0;
    if (index > last) result.push({type: 'text', text: text.slice(last, index)});
    if (match[1] !== undefined) result.push({type: 'strong', children: parseInline(match[1])});
    else if (match[2] !== undefined) result.push({type: 'em', children: parseInline(match[2])});
    else result.push({type: 'link', href: match[4], children: parseInline(match[3])});
    last = index + match[0].length;
  }
  if (last < text.length) result.push({type: 'text', text: text.slice(last)});
  return result;
}

const cells = (line: string) => line.replace(/^\||\|$/g, '').split('|').map(cell => parseInline(cell.trim()));

/** Splits resolved text into paragraphs, lists and tables. */
export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n{2,}/).map(part => part.trim()).filter(Boolean)) {
    const lines = chunk.split('\n');
    let paragraph: string[] = [];
    const flush = () => {if (paragraph.length) blocks.push({type: 'p', children: parseInline(paragraph.join(' '))}); paragraph = [];};
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('- ')) {
        flush();
        const items: Inline[][] = [];
        while (i < lines.length && lines[i].startsWith('- ')) items.push(parseInline(lines[i++].slice(2)));
        i--;
        blocks.push({type: 'ul', items});
      } else if (line.startsWith('|')) {
        flush();
        const rows: Inline[][][] = [];
        while (i < lines.length && lines[i].startsWith('|')) {
          if (!/^\|[\s|:-]+\|$/.test(lines[i])) rows.push(cells(lines[i]));
          i++;
        }
        i--;
        blocks.push({type: 'table', head: rows[0] ?? [], rows: rows.slice(1)});
      } else paragraph.push(line);
    }
    flush();
  }
  return blocks;
}

/** The text without any markup, e.g. for structured data. */
export function plainText(text: string) {
  return text.replace(inlinePattern, (_, strong, em, label) => strong ?? em ?? label).replace(/\n+/g, ' ').trim();
}
