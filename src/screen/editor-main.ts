import './editor.css';
import { loadBundledBoard } from '../board/bundled';
import type { EditStorage } from '../edit/edits';
import { createEditor } from './editor';

/** 編集画面のページ。ブラウザ内の保存領域(localStorage)に、編集結果を保存する。 */

const browserStorage: EditStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
  removeItem: (key) => window.localStorage.removeItem(key),
};

const root = document.getElementById('editor');
if (root) {
  try {
    root.replaceChildren(createEditor(loadBundledBoard(), browserStorage));
  } catch (error) {
    root.textContent = error instanceof Error ? error.message : String(error);
  }
}
