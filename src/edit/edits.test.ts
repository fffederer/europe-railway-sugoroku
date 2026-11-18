import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import type { Quiz, StationSquare } from '../board/types';
import {
  applyEdits,
  editProperty,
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
  it('物件の名称・価格・収益率・解説文を書き換え、ほかの項目と同梱の盤面は変えない', () => {
    const before = structuredClone(stationOf(bundled, 'paris').properties);
    const board = applyEdits(bundled, {
      ...NO_EDITS,
      properties: {
        'paris-1': { name: 'クロワッサンの店', price: 2_000_000, ratePercent: 40, description: 'バターを使ったパン。' },
      },
    });
    const [first, ...rest] = stationOf(board, 'paris').properties;
    expect(first).toEqual({
      ...before[0],
      name: 'クロワッサンの店',
      price: 2_000_000,
      ratePercent: 40,
      description: 'バターを使ったパン。',
    });
    expect(rest).toEqual(before.slice(1));
    expect(stationOf(bundled, 'paris').properties).toEqual(before);
  });

  it('駅のクイズを、編集結果の一覧に置き換える', () => {
    const board = applyEdits(bundled, { ...NO_EDITS, quizzes: { paris: [quiz] } });
    expect(stationOf(board, 'paris').quizzes).toEqual([quiz]);
    expect(stationOf(board, 'london').quizzes).toEqual(stationOf(bundled, 'london').quizzes);
  });
});

describe('JSON ファイルへの書き出しと読み込み', () => {
  it('書き出した編集結果は、読み込むと同じ編集結果になる', () => {
    const edits: DataEdits = {
      properties: { 'paris-1': { name: 'クロワッサンの店' }, 'london-2': { price: 6_000_000, ratePercent: 18 } },
      quizzes: { paris: [quiz], london: [] },
    };
    expect(parseEdits(exportEdits(edits), bundled)).toEqual({ ok: true, edits });
  });

  it('出典を持っていた前の版のクイズも読め、出典は捨てる', () => {
    const old = { format: 'europe-railway-sugoroku/edits', version: 1, properties: {}, quizzes: { paris: [{ ...quiz, source: 'https://example.org' }] } };
    expect(parseEdits(JSON.stringify(old), bundled)).toEqual({ ok: true, edits: { properties: {}, quizzes: { paris: [quiz] } } });
  });
});

describe('不正なファイルの読み込み', () => {
  /** 正しいファイルの中身の一部を書き換えた、ファイルの中身。 */
  const fileWith = (change: (file: Record<string, any>) => void): string => {
    const file = JSON.parse(exportEdits({ properties: { 'paris-1': { name: 'パン屋' } }, quizzes: { paris: [quiz] } }));
    change(file);
    return JSON.stringify(file);
  };
  const problemsOf = (text: string): string[] => {
    const result = parseEdits(text, bundled);
    if (result.ok) throw new Error('受け付けてしまった');
    return result.problems.map((p) => p.at);
  };

  it('JSON として読めないファイルは拒否する', () => {
    expect(problemsOf('{"properties": ')).toEqual(['ファイル全体']);
  });

  it('このゲームの編集結果のファイルでなければ拒否する', () => {
    expect(problemsOf('[]')).toEqual(['ファイル全体']);
    expect(problemsOf(fileWith((f) => delete f.format))).toEqual(['format']);
    expect(problemsOf(fileWith((f) => (f.version = 99)))).toEqual(['version']);
  });

  it('物件の不正な項目を、物件の ID と項目名で示す', () => {
    expect(
      problemsOf(
        fileWith((f) => {
          f.properties['paris-1'] = { name: ' ', price: 1_234_567, ratePercent: -1, description: 3 };
          f.properties['paris-2'] = { industry: 'food' };
          f.properties['nowhere-1'] = { name: 'x' };
        }),
      ),
    ).toEqual([
      'properties.paris-1.name',
      'properties.paris-1.price',
      'properties.paris-1.ratePercent',
      'properties.paris-1.description',
      'properties.paris-2.industry',
      'properties.nowhere-1',
    ]);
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
    const result = parseEdits(fileWith((f) => (f.properties['paris-1'].price = 5)), bundled);
    expect(result).toEqual({
      ok: false,
      problems: [{ at: 'properties.paris-1.price', message: expect.stringContaining('10万円単位') }],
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
  const edits: DataEdits = { properties: { 'paris-1': { price: 3_000_000 } }, quizzes: { paris: [quiz] } };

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
    saveEdits(storage, { properties: { 'london-1': { name: 'x' } }, quizzes: {} });
    expect(importEdits(storage, exportEdits(edits), bundled)).toEqual({ ok: true, edits });
    expect(loadEdits(storage, bundled).edits).toEqual(edits);
  });

  it('不正なファイルを読み込んでも、保存してある編集結果は変わらない', () => {
    const storage = memoryStorage();
    saveEdits(storage, edits);
    const broken = exportEdits({ ...edits, properties: { 'paris-1': { price: -1 } } });
    expect(importEdits(storage, broken, bundled)).toMatchObject({ ok: false });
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
    saveEdits(storage, { properties: { 'paris-1': { price: 5 } }, quizzes: {} });
    const loaded = loadEdits(storage, bundled);
    expect(loaded.edits).toEqual(NO_EDITS);
    expect(loaded.problems.map((p) => p.at)).toEqual(['properties.paris-1.price']);
  });
});

describe('編集画面での編集', () => {
  const parisQuizzes = stationOf(bundled, 'paris').quizzes!;

  it('物件の項目を書き換えると、同梱と違う項目だけが編集結果に残る', () => {
    let edits = editProperty(NO_EDITS, bundled, 'paris-1', { name: 'パン屋', price: 10_000_000 });
    expect(edits.properties).toEqual({ 'paris-1': { name: 'パン屋' } });
    edits = editProperty(edits, bundled, 'paris-1', { name: 'バゲットのパン屋' });
    expect(edits.properties).toEqual({});
  });

  it('駅のクイズを追加・削除すると、同梱と違う駅だけが編集結果に残る', () => {
    let edits = editQuizzes(NO_EDITS, bundled, 'paris', [...parisQuizzes, quiz]);
    expect(edits.quizzes).toEqual({ paris: [...parisQuizzes, quiz] });
    edits = editQuizzes(edits, bundled, 'paris', parisQuizzes.slice(1));
    expect(edits.quizzes).toEqual({ paris: parisQuizzes.slice(1) });
    edits = editQuizzes(edits, bundled, 'paris', parisQuizzes);
    expect(edits.quizzes).toEqual({});
  });
});
