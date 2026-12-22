import {
  FORMATO_NO_ADMITIDO,
  largoDeTexto,
  normalizarTexto,
  type TextoConFormato,
} from '@shared/content/rich-text';
import { EditorContent, useEditor } from '@tiptap/react';
import { useEffect, useId, useState } from 'react';
import { type Control, useController } from 'react-hook-form';
import { Counter } from '@/components/FieldFrame';
import { ErrorIcon } from '@/components/icons';
import { LinkPreview } from '@/features/admin/privacidad/LinkPreview';
import { RICH_TEXT_EXTENSIONS } from '@/features/admin/privacidad/rich-text-extensions';
import { RichTextToolbar } from '@/features/admin/privacidad/RichTextToolbar';

interface RichTextEditorProps {
  control: Control<{ texto: TextoConFormato }>;
  label: string;
  help: string;
  max: number;
}

const sameDocument = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function RichTextEditor({ control, label, help, max }: RichTextEditorProps) {
  const id = useId();
  const { field, fieldState } = useController({ control, name: 'texto' });
  const [formatError, setFormatError] = useState(false);
  const error = formatError ? FORMATO_NO_ADMITIDO : fieldState.error?.message;
  const { onChange, onBlur } = field;

  const editor = useEditor({
    extensions: RICH_TEXT_EXTENSIONS,
    content: field.value,
    injectCSS: false,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
  });

  useEffect(() => {
    const update = () => {
      const documento = normalizarTexto(editor.getJSON());
      setFormatError(documento === null);
      if (documento) onChange(documento);
    };
    editor.on('update', update);
    editor.on('blur', onBlur);
    return () => {
      editor.off('update', update);
      editor.off('blur', onBlur);
    };
  }, [editor, onChange, onBlur]);

  // Cancelar y Recargar sección cambian el valor desde afuera del editor.
  useEffect(() => {
    if (sameDocument(normalizarTexto(editor.getJSON()), field.value)) return;
    editor.commands.setContent(field.value);
  }, [editor, field.value]);

  // Para que un error al guardar lleve el foco al editor.
  useEffect(() => {
    field.ref({ focus: () => editor.commands.focus() });
  }, [editor, field]);

  useEffect(() => {
    editor.setOptions({
      editorProps: {
        attributes: {
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-labelledby': `${id}-titulo`,
          'aria-describedby': [`${id}-ayuda`, `${id}-contador`, error && `${id}-error`]
            .filter(Boolean)
            .join(' '),
          ...(error && { 'aria-invalid': 'true' }),
          class: 'rich-text-editor',
        },
      },
    });
  }, [editor, error, id]);

  return (
    <div className="flex flex-col">
      <p id={`${id}-titulo`} className="mb-1.5 text-base font-semibold text-ink-900">
        {label}
      </p>
      <LinkPreview
        editor={editor}
        className={`rich-text-box rounded bg-white ${error ? 'border-2 border-error-700' : 'border border-ink-500'}`}
      >
        <RichTextToolbar editor={editor} label={label} />
        <EditorContent editor={editor} />
      </LinkPreview>
      <div className="mt-1.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-base text-ink-600">
        <p id={`${id}-ayuda`}>{help}</p>
        <Counter id={`${id}-contador`} length={largoDeTexto(field.value)} max={max} />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 flex items-start gap-2 font-medium text-error-700">
          <ErrorIcon />
          {error}
        </p>
      )}
    </div>
  );
}
