import type { ReactNode } from 'react';
import type { Bloque, EnLinea, Marca, TextoConFormato } from '@shared/content/rich-text';
import { Link } from '@/components/Link';

export function RichText({ text }: { text: TextoConFormato }) {
  return (
    <div className="flex flex-col gap-4">
      {text.content.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </div>
  );
}

function Block({ block }: { block: Bloque }) {
  switch (block.type) {
    case 'heading':
      return block.attrs.level === 2 ? (
        <h2 className="pt-4 font-serif text-2xl leading-snug font-bold text-night-900">
          <Inline nodes={block.content} />
        </h2>
      ) : (
        <h3 className="pt-2 font-serif text-xl leading-snug font-bold text-night-900">
          <Inline nodes={block.content} />
        </h3>
      );
    case 'paragraph':
      return (
        <p>
          <Inline nodes={block.content} />
        </p>
      );
    case 'bulletList':
      return (
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <ListItems items={block.content} />
        </ul>
      );
    case 'orderedList':
      return (
        <ol start={block.attrs?.start} className="flex list-decimal flex-col gap-2 pl-6">
          <ListItems items={block.content} />
        </ol>
      );
  }
}

function ListItems({ items }: { items: Extract<Bloque, { type: 'bulletList' }>['content'] }) {
  return items.map((item, index) => (
    <li key={index}>
      {item.content.map((paragraph, position) => (
        <Block key={position} block={paragraph} />
      ))}
    </li>
  ));
}

function Inline({ nodes = [] }: { nodes?: EnLinea[] }) {
  return nodes.map((node, index) =>
    node.type === 'hardBreak' ? (
      <br key={index} />
    ) : (
      <Marked key={index} marks={node.marks}>
        {node.text}
      </Marked>
    ),
  );
}

function Marked({ marks = [], children }: { marks?: Marca[]; children: ReactNode }) {
  return marks.reduce<ReactNode>((content, mark) => {
    switch (mark.type) {
      case 'bold':
        return <strong className="font-semibold">{content}</strong>;
      case 'italic':
        return <em>{content}</em>;
      case 'link':
        return <Link href={mark.attrs.href}>{content}</Link>;
    }
  }, children);
}
