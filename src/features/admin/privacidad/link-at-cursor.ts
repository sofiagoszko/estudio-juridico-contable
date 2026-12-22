import type { Editor } from '@tiptap/react';

export function linkAtCursor(editor: Editor): string | null {
  const href: unknown = editor.getAttributes('link').href;
  return editor.isActive('link') && typeof href === 'string' ? href : null;
}
