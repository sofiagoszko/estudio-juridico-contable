import { type Inline, parseMarkdown } from '@/utils/markdown';

const HEADING_STYLES = {
  1: 'font-serif text-h2 text-night-900',
  2: 'mt-4 font-serif text-h3 text-night-900',
  3: 'mt-2 text-ui font-semibold text-night-900',
};

export function Markdown({ source }: { source: string }) {
  return (
    <div className="flex flex-col gap-4">
      {parseMarkdown(source).map((block, index) => {
        const key = `${block.type}-${index}`;

        if (block.type === 'heading') {
          const Heading = block.level === 1 ? 'h2' : block.level === 2 ? 'h3' : 'h4';
          return (
            <Heading key={key} className={HEADING_STYLES[block.level]}>
              <InlineText content={block.content} />
            </Heading>
          );
        }
        if (block.type === 'list') {
          const List = block.ordered ? 'ol' : 'ul';
          return (
            <List
              key={key}
              className={`flex flex-col gap-2 pl-6 ${block.ordered ? 'list-decimal' : 'list-disc'}`}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <InlineText content={item} />
                </li>
              ))}
            </List>
          );
        }
        return (
          <p key={key}>
            <InlineText content={block.content} />
          </p>
        );
      })}
    </div>
  );
}

function InlineText({ content }: { content: Inline[] }) {
  return content.map(({ text, bold }, index) =>
    bold ? <strong key={index}>{text}</strong> : <span key={index}>{text}</span>,
  );
}
