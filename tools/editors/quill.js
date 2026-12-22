import Quill from 'quill';
const q = new Quill('#editor', { theme: false, placeholder: 'Enter a prompt for Gemini' });
// Gemini'nin DOM imzası: .ql-editor contenteditable
const dom = q.root;
dom.setAttribute('aria-label', 'Enter a prompt for Gemini');
window.__model = () => q.getText().replace(/\n+$/, '');
window.__editorName = 'Quill';
