import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { schema } from 'prosemirror-schema-basic';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap } from 'prosemirror-commands';

const view = new EditorView(document.getElementById('editor'), {
  state: EditorState.create({ schema, plugins: [keymap(baseKeymap)] }),
});
view.dom.setAttribute('contenteditable', 'true');
view.dom.setAttribute('data-testid', 'prompt-textarea');

// Editörün İÇ MODELİNDEKİ metin. DOM'daki değil — asıl soru bu.
window.__model = () => view.state.doc.textBetween(0, view.state.doc.content.size, '\n');
window.__editorName = 'ProseMirror';
