import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import type { Quiz, StationSquare } from '../board/types';
import {
  applyEdits,
  editQuizzes,
  exportEdits,
  importEdits,
  loadEdits,
  NO_EDITS,
  parseEdits,
  resetEdits,
  saveEdits,
  type DataEdits,
  type EditStorage,
} from './edits';

const bundled = loadBundledBoard();

const stationOf = (board: typeof bundled, id: string): StationSquare => {
  const square = board.squares.find((s) => s.id === id);
  if (square?.kind !== 'station') throw new Error(`no station ${id}`);
  return square;
};

const quiz: Quiz = {
  question: 'パリの空港は?',
  choices: ['シャルル・ド・ゴール空港', 'ヒースロー空港', 'スキポール空港', 'テーゲル空港'],
  answer: 0,
  topic: 'landmark',
};

describe('編集結果を盤面に反映する', () => {
  it('駅のクイズを、編集結果の一覧に置き換える', () => {
    const board = applyEdits(bundled, { ...NO_EDITS, quizzes: { paris: [quiz] } });
    expect(stationOf(board, 'paris').quizzes).toEqual([quiz]);
    expect(stationOf(board, 'london').quizzes).toEqual(stationOf(bundled, 'london').quizzes);
    expect(stationOf(board, 'paris').properties).toEqual(stationOf(bundled, 'paris').properties);
  });
});

describe('JSON ファイルへの書き出しと読み込み', () => {
  it('書き出した編集結果は、読み込むと同じ編集結果になる', () => {
    const edits: DataEdits = { quizzes: { paris: [quiz], london: [] } };
    expect(parseEdits(exportEdits(edits), bundled)).toEqual({ ok: true, edits });
  });

  it('書き出したファイルは、物件の編集を持たない', () => {
    expect(Object.keys(JSON.parse(exportEdits({ quizzes: { paris: [quiz] } })))).toEqual(['format', 'version', 'quizzes']);
  });

  it('物件の編集を持っていた前の版(1)のファイルも読め、物件の編集は捨ててクイズだけ読む', () => {
    const old = {
      format: 'europe-railway-sugoroku/edits',
      version: 1,
      properties: { 'paris-1': { name: 'クロワッサンの店' }, 'nowhere-1': { price: -1 } },
      quizzes: { paris: [{ ...quiz, source: 'https://example.org' }] },
    };
    expect(parseEdits(JSON.stringify(old), bundled)).toEqual({ ok: true, edits: { quizzes: { paris: [quiz] } } });
  });
});

describe('不正なファイルの読み込み', () => {
  /** 正しいファイルの中身の一部を書き換えた、ファイルの中身。 */
  const fileWith = (change: (file: Record<string, any>) => void): string => {
    const file = JSON.parse(exportEdits({ quizzes: { paris: [quiz] } }));
    change(file);
    return JSON.stringify(file);
  };
  const problemsOf = (text: string): string[] => {
    const result = parseEdits(text, bundled);
    if (result.ok) throw new Error('受け付けてしまった');
    return result.problems.map((p) => p.at);
  };

  it('JSON として読めないファイルは拒否する', () => {
    expect(problemsOf('{"quizzes": ')).toEqual(['ファイル全体']);
  });

  it('このゲームの編集結果のファイルでなければ拒否する', () => {
    expect(problemsOf('[]')).toEqual(['ファイル全体']);
    expect(problemsOf(fileWith((f) => delete f.format))).toEqual(['format']);
    expect(problemsOf(fileWith((f) => (f.version = 99)))).toEqual(['version']);
  });

  it('いまの版のファイルに物件の編集があれば、ない項目として示す', () => {
    expect(problemsOf(fileWith((f) => (f.properties = { 'paris-1': { name: 'パン屋' } })))).toEqual(['properties']);
  });

  it('クイズの不正な項目を、駅の ID・クイズの番号・項目名で示す', () => {
    expect(
      problemsOf(
        fileWith((f) => {
          f.quizzes.paris.push({ ...quiz, question: '', choices: ['a', 'a', 'b', 'c'], answer: 4, topic: 'sports' });
          f.quizzes.london = [{ ...quiz, choices: ['a', 'b', 'c'] }];
          f.quizzes['paris-london-1'] = [];
        }),
      ),
    ).toEqual([
      'quizzes.paris[1].question',
      'quizzes.paris[1].choices',
      'quizzes.paris[1].answer',
      'quizzes.paris[1].topic',
      'quizzes.london[0].choices',
      'quizzes.paris-london-1',
    ]);
  });

  it('不正な箇所には、何が不正かの説明が付く', () => {
    const result = parseEdits(fileWith((f) => (f.quizzes.paris[0].answer = 4)), bundled);
    expect(result).toEqual({
      ok: false,
      problems: [{ at: 'quizzes.paris[0].answer', message: expect.stringContaining('正解の選択肢の番号') }],
    });
  });
});

/** メモリの上の保存領域。 */
function memoryStorage(): EditStorage {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

describe('ブラウザ内の編集結果', () => {
  const edits: DataEdits = { quizzes: { paris: [quiz] } };
  const broken = { ...quiz, answer: 4 };

  it('何も保存していなければ、編集はない', () => {
    expect(loadEdits(memoryStorage(), bundled)).toEqual({ edits: NO_EDITS, problems: [] });
  });

  it('保存した編集結果を読み込める', () => {
    const storage = memoryStorage();
    expect(saveEdits(storage, edits)).toBe(true);
    expect(loadEdits(storage, bundled)).toEqual({ edits, problems: [] });
  });

  it('正しいファイルを読み込むと、保存してある編集結果がその中身に替わる', () => {
    const storage = memoryStorage();
    saveEdits(storage, { quizzes: { london: [] } });
    expect(importEdits(storage, exportEdits(edits), bundled)).toEqual({ ok: true, edits });
    expect(loadEdits(storage, bundled).edits).toEqual(edits);
  });

  it('不正なファイルを読み込んでも、保存してある編集結果は変わらない', () => {
    const storage = memoryStorage();
    saveEdits(storage, edits);
    expect(importEdits(storage, exportEdits({ quizzes: { paris: [broken] } }), bundled)).toMatchObject({ ok: false });
    expect(importEdits(storage, 'not json', bundled)).toMatchObject({ ok: false });
    expect(loadEdits(storage, bundled)).toEqual({ edits, problems: [] });
  });

  it('同梱のデータに戻すと、編集はなくなる', () => {
    const storage = memoryStorage();
    saveEdits(storage, edits);
    resetEdits(storage);
    expect(loadEdits(storage, bundled)).toEqual({ edits: NO_EDITS, problems: [] });
  });

  it('保存してある編集結果が読めなければ、編集はないものとして、読めない箇所を返す', () => {
    const storage = memoryStorage();
    saveEdits(storage, { quizzes: { paris: [broken] } });
    const loaded = loadEdits(storage, bundled);
    expect(loaded.edits).toEqual(NO_EDITS);
    expect(loaded.problems.map((p) => p.at)).toEqual(['quizzes.paris[0].answer']);
  });
});

describe('編集画面での編集', () => {
  const parisQuizzes = stationOf(bundled, 'paris').quizzes!;

  it('駅のクイズを追加・削除すると、同梱と違う駅だけが編集結果に残る', () => {
    let edits = editQuizzes(NO_EDITS, bundled, 'paris', [...parisQuizzes, quiz]);
    expect(edits.quizzes).toEqual({ paris: [...parisQuizzes, quiz] });
    edits = editQuizzes(edits, bundled, 'paris', parisQuizzes.slice(1));
    expect(edits.quizzes).toEqual({ paris: parisQuizzes.slice(1) });
    edits = editQuizzes(edits, bundled, 'paris', parisQuizzes);
    expect(edits.quizzes).toEqual({});
  });
});
