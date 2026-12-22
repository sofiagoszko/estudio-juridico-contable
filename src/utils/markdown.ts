export interface Inline {
  text: string;
  bold: boolean;
}

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; content: Inline[] }
  | { type: 'paragraph'; content: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] };

const HEADING = /^(#{1,3})\s+(.*)$/;
const UNORDERED_ITEM = /^[-*]\s+(.*)$/;
const ORDERED_ITEM = /^\d+[.)]\s+(.*)$/;

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const closeParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', content: parseInline(paragraph.join(' ')) });
      paragraph = [];
    }
  };

  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    const heading = HEADING.exec(line);
    const unordered = UNORDERED_ITEM.exec(line);
    const ordered = ORDERED_ITEM.exec(line);

    if (line === '') {
      closeParagraph();
    } else if (heading?.[1] && heading[2] !== undefined) {
      closeParagraph();
      blocks.push({
        type: 'heading',
        level: headingLevel(heading[1].length),
        content: parseInline(heading[2]),
      });
    } else if (unordered?.[1] !== undefined || ordered?.[1] !== undefined) {
      closeParagraph();
      addListItem(blocks, ordered !== null, unordered?.[1] ?? ordered?.[1] ?? '');
    } else {
      paragraph.push(line);
    }
  }
  closeParagraph();
  return blocks;
}

function addListItem(blocks: Block[], ordered: boolean, text: string) {
  const last = blocks.at(-1);
  if (last?.type === 'list' && last.ordered === ordered) {
    last.items.push(parseInline(text));
  } else {
    blocks.push({ type: 'list', ordered, items: [parseInline(text)] });
  }
}

function headingLevel(hashes: number): 1 | 2 | 3 {
  if (hashes === 1) return 1;
  return hashes === 2 ? 2 : 3;
}

function parseInline(text: string): Inline[] {
  return text
    .split('**')
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter(({ text: part }) => part !== '');
}
