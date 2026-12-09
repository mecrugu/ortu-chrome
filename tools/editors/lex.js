import { createEditor, $getRoot } from 'lexical';
import { registerRichText } from '@lexical/rich-text';
import { registerHistory, createEmptyHistoryState } from '@lexical/history';

const el = document.getElementById('editor');
el.setAttribute('contenteditable', 'true');
el.setAttribute('data-testid', 'prompt-textarea');

const editor = createEditor({ namespace: 'ortu-test', onError: (e) => console.error('LEXICAL', e) });
editor.setRootElement(el);
registerRichText(editor);
registerHistory(editor, createEmptyHistoryState(), 300);

window.__model = () => {
  let t = '';
  editor.getEditorState().read(() => { t = $getRoot().getTextContent(); });
  return t;
};
window.__editorName = 'Lexical';
