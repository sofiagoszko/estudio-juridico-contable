import { type ChainedCommands, type Editor, useEditorState } from '@tiptap/react';
import { Fragment, type JSX, type ReactNode, useState } from 'react';
import {
  BoldIcon,
  BulletListIcon,
  ClearFormatIcon,
  HeadingIcon,
  ItalicIcon,
  LinkIcon,
  OrderedListIcon,
  RedoIcon,
  SubheadingIcon,
  UndoIcon,
  UnlinkIcon,
} from '@/components/icons';
import { RICH_TEXT_FORMATS } from '@/config';
import { LinkDialog } from '@/features/admin/privacidad/LinkDialog';
import { linkAtCursor } from '@/features/admin/privacidad/link-at-cursor';

type Format = (typeof RICH_TEXT_FORMATS)[number];

const ICONS: Record<Format['label'], () => JSX.Element> = {
  Negrita: BoldIcon,
  Cursiva: ItalicIcon,
  Título: HeadingIcon,
  Subtítulo: SubheadingIcon,
  'Lista numerada': OrderedListIcon,
  Lista: BulletListIcon,
};

function toggle(chain: ChainedCommands, format: Format): ChainedCommands {
  switch (format.kind) {
    case 'mark':
      return chain.toggleMark(format.name);
    case 'node':
      return chain.toggleNode(format.name, 'paragraph', format.attrs);
    case 'list':
      return chain.toggleList(format.name, 'listItem');
  }
}

const BUTTON =
  'inline-flex size-11 cursor-pointer items-center justify-center rounded text-night-900 not-disabled:hover:bg-white aria-pressed:bg-night-900 aria-pressed:text-white not-disabled:aria-pressed:hover:bg-accent-600 disabled:cursor-not-allowed disabled:text-ink-500';

interface ToolButtonProps {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolButton({ label, pressed, disabled, onClick, children }: ToolButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={BUTTON}
    >
      {children}
    </button>
  );
}

const Separator = () => <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />;

export function RichTextToolbar({ editor, label }: { editor: Editor; label: string }) {
  const [linking, setLinking] = useState<string | null>(null);
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      formats: RICH_TEXT_FORMATS.map((format) =>
        current.isActive(format.name, 'attrs' in format ? format.attrs : undefined),
      ),
      link: current.isActive('link'),
      href: linkAtCursor(current),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });
  const run = (command: (chain: ChainedCommands) => ChainedCommands) =>
    command(editor.chain().focus()).run();

  const openLink = () => setLinking(state.href ?? '');

  return (
    <>
      <div
        role="group"
        aria-label={`Formato de ${label.toLowerCase()}`}
        className="flex flex-wrap items-center gap-1 rounded-t border-b border-line bg-mist-100 p-1.5"
      >
        {RICH_TEXT_FORMATS.map((format, index) => {
          const Icon = ICONS[format.label];
          return (
            <Fragment key={format.label}>
              {index > 0 && RICH_TEXT_FORMATS[index - 1]?.kind !== format.kind && <Separator />}
              <ToolButton
                label={format.label}
                pressed={state.formats[index]}
                onClick={() => run((chain) => toggle(chain, format))}
              >
                <Icon />
              </ToolButton>
            </Fragment>
          );
        })}
        <Separator />
        <ToolButton label="Enlace" pressed={state.link} onClick={openLink}>
          <LinkIcon />
        </ToolButton>
        <ToolButton
          label="Quitar enlace"
          disabled={!state.link}
          onClick={() => run((chain) => chain.extendMarkRange('link').unsetLink())}
        >
          <UnlinkIcon />
        </ToolButton>
        <Separator />
        <ToolButton
          label="Borrar formato"
          onClick={() => run((chain) => chain.unsetAllMarks().clearNodes())}
        >
          <ClearFormatIcon />
        </ToolButton>
        <Separator />
        <ToolButton
          label="Deshacer"
          disabled={!state.canUndo}
          onClick={() => run((chain) => chain.undo())}
        >
          <UndoIcon />
        </ToolButton>
        <ToolButton
          label="Rehacer"
          disabled={!state.canRedo}
          onClick={() => run((chain) => chain.redo())}
        >
          <RedoIcon />
        </ToolButton>
      </div>
      {linking !== null && (
        <LinkDialog
          initial={linking}
          onClose={() => {
            setLinking(null);
            editor.commands.focus();
          }}
          onConfirm={(href) => {
            setLinking(null);
            run((chain) => chain.extendMarkRange('link').setLink({ href }));
          }}
        />
      )}
    </>
  );
}
