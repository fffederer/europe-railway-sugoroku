import {
  MONEY_UNIT,
  QUIZ_CHOICES,
  QUIZ_TOPICS,
  type Board,
  type Property,
  type PropertyId,
  type Quiz,
  type SquareId,
} from '../board/types';

/**
 * 編集結果: 同梱の盤面データへの上書き分。編集画面で直した物件とクイズだけを持つ。
 * 駅・マス・路線・航路は対象外で、データファイルを直接直す。
 */

/** 物件で編集できる項目。 */
export type PropertyEdit = Partial<Pick<Property, 'name' | 'price' | 'ratePercent' | 'description'>>;

/** 編集結果。物件は項目ごと、クイズは駅ごとに、同梱の盤面データを上書きする。 */
export type DataEdits = {
  /** 物件の ID ごとの、書き換えた項目。書いていない項目は同梱のまま。 */
  properties: Record<PropertyId, PropertyEdit>;
  /** 駅の ID ごとの、その駅のクイズの一覧(追加・削除を含めた全体)。書いていない駅は同梱のまま。 */
  quizzes: Record<SquareId, Quiz[]>;
};

/** 何も編集していない編集結果。 */
export const NO_EDITS: DataEdits = { properties: {}, quizzes: {} };

/** 盤面に編集結果を反映した、新しい盤面を返す。もとの盤面は変えない。盤面にない物件・駅の編集は無視する。 */
export function applyEdits(board: Board, edits: DataEdits): Board {
  return {
    ...board,
    squares: board.squares.map((square) => {
      if (square.kind !== 'station') return square;
      const quizzes = edits.quizzes[square.id];
      return {
        ...square,
        properties: square.properties.map((p) => ({ ...p, ...edits.properties[p.id] })),
        ...(quizzes ? { quizzes: quizzes.map((q) => ({ ...q, choices: [...q.choices] })) } : {}),
      };
    }),
  };
}

/**
 * 物件 propertyId の項目を change のとおりに書き換えた編集結果を返す。
 * 同梱の盤面 bundled と同じ値になった項目は、編集結果から外す(項目がなくなれば物件ごと外す)。
 */
export function editProperty(edits: DataEdits, bundled: Board, propertyId: PropertyId, change: PropertyEdit): DataEdits {
  const original = bundled.squares
    .flatMap((s) => (s.kind === 'station' ? s.properties : []))
    .find((p) => p.id === propertyId);
  if (!original) return edits;
  const merged: PropertyEdit = { ...edits.properties[propertyId], ...change };
  const kept = Object.fromEntries(
    Object.entries(merged).filter(([field, value]) => original[field as keyof PropertyEdit] !== value),
  );
  const { [propertyId]: _, ...others } = edits.properties;
  return { ...edits, properties: Object.keys(kept).length > 0 ? { ...others, [propertyId]: kept } : others };
}

/**
 * 駅 stationId のクイズを quizzes の一覧にした編集結果を返す。
 * 同梱の盤面 bundled と同じ一覧になったら、その駅を編集結果から外す。
 */
export function editQuizzes(edits: DataEdits, bundled: Board, stationId: SquareId, quizzes: Quiz[]): DataEdits {
  const station = bundled.squares.find((s) => s.id === stationId);
  if (station?.kind !== 'station') return edits;
  const original = station.quizzes ?? [];
  const same = original.length === quizzes.length && original.every((q, i) => sameQuiz(q, quizzes[i]!));
  const { [stationId]: _, ...others } = edits.quizzes;
  return { ...edits, quizzes: same ? others : { ...others, [stationId]: quizzes } };
}

const sameQuiz = (a: Quiz, b: Quiz): boolean =>
  a.question === b.question &&
  a.answer === b.answer &&
  a.topic === b.topic &&
  a.choices.length === b.choices.length &&
  a.choices.every((c, i) => c === b.choices[i]);

/** JSON ファイルの中身であることを示す印。 */
const FILE_FORMAT = 'europe-railway-sugoroku/edits';
/** JSON ファイルの形式の版番号。 */
const FILE_VERSION = 1;

/** 編集結果を、JSON ファイルの中身(文字列)にする。 */
export function exportEdits(edits: DataEdits): string {
  return JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, ...edits }, null, 2);
}

/** 読み込んだファイルの不正な箇所。at は場所("properties.paris-1.price" など)、message は何が不正か。 */
export type EditProblem = { at: string; message: string };

/** ファイルを読んだ結果。正しければ編集結果を、不正なら不正な箇所をすべて返す。 */
export type ParseResult = { ok: true; edits: DataEdits } | { ok: false; problems: EditProblem[] };

/**
 * JSON ファイルの中身を、盤面 board への編集結果として読む。
 * 形式が不正なら、不正な箇所をすべて返す(編集結果は返さない)。
 */
export function parseEdits(text: string, board: Board): ParseResult {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return rejected('ファイル全体', 'JSON として読めません。');
  }
  if (!isRecord(file)) return rejected('ファイル全体', '編集結果のファイルではありません。');
  if (file.format !== FILE_FORMAT) {
    return rejected('format', `「${FILE_FORMAT}」ではありません。このゲームの編集結果のファイルではありません。`);
  }
  if (file.version !== FILE_VERSION) {
    return rejected('version', `この版のゲームで読める形式の版番号は ${FILE_VERSION} です。`);
  }
  const problems: EditProblem[] = [];
  for (const key of Object.keys(file)) {
    if (!['format', 'version', 'properties', 'quizzes'].includes(key)) {
      problems.push({ at: key, message: '編集結果のファイルにない項目です。' });
    }
  }
  problems.push(...checkEdits({ properties: file.properties, quizzes: file.quizzes }, board));
  if (problems.length > 0) return { ok: false, problems };
  const { properties, quizzes } = file as DataEdits;
  return { ok: true, edits: { properties, quizzes: withoutDroppedKeys(quizzes) } };
}

/** 前の版のクイズにあった項目(出典)を捨てたクイズの一覧。 */
function withoutDroppedKeys(quizzes: DataEdits['quizzes']): DataEdits['quizzes'] {
  return Object.fromEntries(
    Object.entries(quizzes).map(([id, list]) => [
      id,
      list.map((quiz) => Object.fromEntries(Object.entries(quiz).filter(([key]) => !DROPPED_QUIZ_KEYS.includes(key))) as Quiz),
    ]),
  );
}

const rejected = (at: string, message: string): ParseResult => ({ ok: false, problems: [{ at, message }] });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isFilledText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

const PROPERTY_FIELDS: Record<keyof PropertyEdit, { sound: (value: unknown) => boolean; rule: string }> = {
  name: { sound: isFilledText, rule: '空でない文字列にしてください。' },
  price: {
    sound: (v) => typeof v === 'number' && v > 0 && Number.isInteger(v / MONEY_UNIT),
    rule: '10万円単位の正の金額(円)にしてください。',
  },
  ratePercent: {
    sound: (v) => typeof v === 'number' && Number.isInteger(v) && v >= 0,
    rule: '0 以上の整数(%)にしてください。',
  },
  description: { sound: isFilledText, rule: '空でない文字列にしてください。' },
};

/**
 * 編集結果が盤面 board に対して正しいかを確かめ、不正な箇所をすべて返す。問題がなければ空。
 * 物件は盤面にある ID で、編集できる項目だけを正しい値で書く。クイズは駅の ID ごとの一覧で、どれも正解が1つの4択。
 */
export function checkEdits(edits: { properties: unknown; quizzes: unknown }, board: Board): EditProblem[] {
  const problems: EditProblem[] = [];
  const stationIds = new Set(board.squares.filter((s) => s.kind === 'station').map((s) => s.id));
  const propertyIds = new Set(
    board.squares.flatMap((s) => (s.kind === 'station' ? s.properties.map((p) => p.id) : [])),
  );

  if (!isRecord(edits.properties)) {
    problems.push({ at: 'properties', message: '物件の ID ごとの編集を並べたオブジェクトにしてください。' });
  } else {
    for (const [id, edit] of Object.entries(edits.properties)) {
      const at = `properties.${id}`;
      if (!propertyIds.has(id)) {
        problems.push({ at, message: 'この ID の物件はありません。' });
      } else if (!isRecord(edit)) {
        problems.push({ at, message: '書き換える項目を並べたオブジェクトにしてください。' });
      } else {
        for (const [field, value] of Object.entries(edit)) {
          const spec = PROPERTY_FIELDS[field as keyof PropertyEdit];
          if (!spec) {
            problems.push({ at: `${at}.${field}`, message: '編集できる項目は、名称・価格・収益率・解説文だけです。' });
          } else if (!spec.sound(value)) {
            problems.push({ at: `${at}.${field}`, message: spec.rule });
          }
        }
      }
    }
  }

  if (!isRecord(edits.quizzes)) {
    problems.push({ at: 'quizzes', message: '駅の ID ごとのクイズの一覧を並べたオブジェクトにしてください。' });
  } else {
    for (const [id, list] of Object.entries(edits.quizzes)) {
      const at = `quizzes.${id}`;
      if (!stationIds.has(id)) {
        problems.push({ at, message: 'この ID の駅はありません。' });
      } else if (!Array.isArray(list)) {
        problems.push({ at, message: 'クイズの一覧(配列)にしてください。' });
      } else {
        list.forEach((quiz, index) => problems.push(...quizProblems(quiz, `${at}[${index}]`)));
      }
    }
  }
  return problems;
}

const QUIZ_KEYS = ['question', 'choices', 'answer', 'topic'];
/** 前の版のクイズにあった項目。読み込むときに捨てる。 */
const DROPPED_QUIZ_KEYS = ['source'];

function quizProblems(quiz: unknown, at: string): EditProblem[] {
  if (!isRecord(quiz)) return [{ at, message: 'クイズのオブジェクトにしてください。' }];
  const problems: EditProblem[] = [];
  const problem = (field: string, message: string): void => void problems.push({ at: `${at}.${field}`, message });
  const { question, choices, answer, topic } = quiz;
  if (!isFilledText(question)) problem('question', '問題文を書いてください。');
  const soundChoices =
    Array.isArray(choices) &&
    choices.length === QUIZ_CHOICES &&
    choices.every(isFilledText) &&
    new Set(choices.map((c: string) => c.trim())).size === QUIZ_CHOICES;
  if (!soundChoices) problem('choices', `空でない、互いに違う選択肢をちょうど${QUIZ_CHOICES}つ書いてください。`);
  if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= QUIZ_CHOICES) {
    problem('answer', `正解の選択肢の番号(0〜${QUIZ_CHOICES - 1})にしてください。`);
  }
  if (!QUIZ_TOPICS.includes(topic as Quiz['topic'])) problem('topic', `題材は ${QUIZ_TOPICS.join('・')} のどれかにしてください。`);
  for (const key of Object.keys(quiz)) {
    if (!QUIZ_KEYS.includes(key) && !DROPPED_QUIZ_KEYS.includes(key)) problem(key, 'クイズにない項目です。');
  }
  return problems;
}

/** 保存領域。ブラウザの localStorage を渡す。 */
export type EditStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const STORAGE_KEY = 'europe-railway-sugoroku/edits';

/**
 * ブラウザ内に保存してある編集結果を、盤面 board への編集結果として読む。
 * 何も保存していなければ編集はない。保存してあるものが読めなければ、編集はないものとして、読めない箇所を problems に返す。
 */
export function loadEdits(storage: EditStorage, board: Board): { edits: DataEdits; problems: EditProblem[] } {
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    text = null;
  }
  if (text === null) return { edits: NO_EDITS, problems: [] };
  const result = parseEdits(text, board);
  return result.ok ? { edits: result.edits, problems: [] } : { edits: NO_EDITS, problems: result.problems };
}

/** 編集結果をブラウザ内に保存する。前の編集結果は置き換わる。保存できなかったら false を返す。 */
export function saveEdits(storage: EditStorage, edits: DataEdits): boolean {
  try {
    storage.setItem(STORAGE_KEY, exportEdits(edits));
    return true;
  } catch {
    return false;
  }
}

/**
 * JSON ファイルの中身を読み込んで、ブラウザ内の編集結果をその中身に替える。
 * 形式が不正なら、不正な箇所を返し、保存してある編集結果は変えない。
 */
export function importEdits(storage: EditStorage, text: string, board: Board): ParseResult {
  const result = parseEdits(text, board);
  if (result.ok && !saveEdits(storage, result.edits)) {
    return rejected('ファイル全体', 'ブラウザ内に保存できませんでした。');
  }
  return result;
}

/** 編集内容を捨てて、同梱のデータに戻す。 */
export function resetEdits(storage: EditStorage): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // 保存領域が使えないときは、もともと何も保存できていない。
  }
}
