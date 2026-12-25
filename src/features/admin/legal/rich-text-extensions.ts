import { ENLACE_PERMITIDO, NIVELES_DE_TITULO } from '@shared/content/rich-text';
import { ListItem } from '@tiptap/extension-list';
import StarterKit from '@tiptap/starter-kit';

const FlatListItem = ListItem.extend({
  content: 'paragraph+',
  addKeyboardShortcuts() {
    return { Enter: () => this.editor.commands.splitListItem(this.name) };
  },
});

// Solo lo que admite shared/content/rich-text.ts.
export const RICH_TEXT_EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [...NIVELES_DE_TITULO] },
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    listItem: false,
    link: {
      openOnClick: false,
      autolink: false,
      isAllowedUri: (url) => ENLACE_PERMITIDO.test(url),
    },
  }),
  FlatListItem,
];
