import {
  FAMES,
  INDUSTRIES,
  INDUSTRY_NAMES,
  MAN,
  MIN_RATE_PERCENT,
  MONEY_UNIT,
  PRICE_BASIS_KINDS,
  PRICE_BASIS_NAMES,
  PROPERTY_TAGS,
  PROPERTY_TAG_NAMES,
  type Fame,
  type Industry,
  type PriceBasis,
  type Property,
  type PropertyTag,
  type SquareId,
} from './types';

/**
 * 物件データの表: 全物件を1つの表にした UTF-8 の TSV(1行1物件)。格子の盤面の物件は、これで持つ。
 *
 * - 1行目は見出し(PROPERTY_TABLE_HEADER)。空の行は読み飛ばす。改行は LF でも CRLF でもよい。
 * - 種別とタグは名前(食品・ワインなど)で書く。タグは「,」か「、」で区切り、なければ空にする。
 * - 価格は万円、収益率は%の整数で書く。
 * - 同一物件は1行にまとめ、件数の列で表す(価格・収益率・解説は同一物件どうしで必ず同じ)。
 * - 根拠の指標と根拠の値は、企業と歴史のある名所の価格の根拠(来訪者数は万人/年、売上高は直近3年の平均で億ユーロ。小数でよい)。
 *   ほかの物件は両方とも空にする。価格は価格の換算表(price-scale.ts)で出す。概数でよく、照合の対象外。
 * - 言語版の数は、来訪者数を根拠にする名所だけに書く(題材の記事がある Wikipedia の言語版の数。名所の格を決める)。ほかは空にする。
 * - 表の行の順は自由。駅の中の並び順は、読み込むときに決める(propertiesByStation)。
 */

/** 表の列の名前(見出しの行に並べるもの)。 */
export const PROPERTY_TABLE_COLUMNS = [
  '駅ID',
  '物件名',
  '種別',
  'タグ',
  '知名度',
  '価格(万円)',
  '収益率(%)',
  '件数',
  '根拠の指標',
  '根拠の値',
  '言語版の数',
  '解説',
] as const;

export type PropertyTableColumn = (typeof PROPERTY_TABLE_COLUMNS)[number];

/** 見出しの行。 */
export const PROPERTY_TABLE_HEADER = PROPERTY_TABLE_COLUMNS.join('\t');

/** 表の1行: 1件の物件か、件数ぶんの同一物件。 */
export type PropertyRow = {
  station: SquareId;
  name: string;
  industry: Industry;
  tags: PropertyTag[];
  fame: Fame;
  /** 定価(円)。 */
  price: number;
  ratePercent: number;
  /** 同一物件の件数(1以上)。 */
  count: number;
  description: string;
  /** 価格の根拠(企業と歴史のある名所だけ)。あれば、価格は価格の換算表(price-scale.ts)で出す。 */
  basis?: PriceBasis;
};

/** 表の不正な箇所。line は表の行番号(見出しが1)、column は列の名前(行の形が違うときは「行全体」)。 */
export type PropertyTableProblem = { line: number; column: PropertyTableColumn | '行全体'; message: string };

export type PropertyTableResult = { ok: true; rows: PropertyRow[] } | { ok: false; problems: PropertyTableProblem[] };

const INDUSTRY_BY_NAME = new Map(INDUSTRIES.map((industry) => [INDUSTRY_NAMES[industry], industry]));
const TAG_BY_NAME = new Map(PROPERTY_TAGS.map((tag) => [PROPERTY_TAG_NAMES[tag], tag]));
const BASIS_BY_NAME = new Map(PRICE_BASIS_KINDS.map((kind) => [PRICE_BASIS_NAMES[kind], kind]));

/** 表(TSV)を読む。不正な箇所があれば、行は返さず、不正な箇所をすべて返す。 */
export function parsePropertyTable(text: string): PropertyTableResult {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== PROPERTY_TABLE_HEADER) {
    return { ok: false, problems: [{ line: 1, column: '行全体', message: `見出しの行は「${PROPERTY_TABLE_COLUMNS.join('・')}」をタブで区切ったものにしてください。` }] };
  }
  const rows: PropertyRow[] = [];
  const problems: PropertyTableProblem[] = [];
  lines.slice(1).forEach((line, index) => {
    if (line.trim() === '') return;
    const parsed = parseRow(line, index + 2);
    if ('problems' in parsed) problems.push(...parsed.problems);
    else rows.push(parsed.row);
  });
  return problems.length > 0 ? { ok: false, problems } : { ok: true, rows };
}

function parseRow(line: string, lineNumber: number): { row: PropertyRow } | { problems: PropertyTableProblem[] } {
  const cells = line.split('\t');
  if (cells.length !== PROPERTY_TABLE_COLUMNS.length) {
    return {
      problems: [{ line: lineNumber, column: '行全体', message: `列は ${PROPERTY_TABLE_COLUMNS.length} 個にしてください(いまは ${cells.length} 個)。` }],
    };
  }
  const problems: PropertyTableProblem[] = [];
  const problem = (column: PropertyTableColumn, message: string): void => void problems.push({ line: lineNumber, column, message });
  const [station, name, industryName, tagText, fameText, priceText, rateText, countText, basisName, basisText, editionsText, description] =
    cells.map((c) => c.trim()) as [string, string, string, string, string, string, string, string, string, string, string, string];

  if (station === '') problem('駅ID', '駅の ID を書いてください。');
  if (name === '') problem('物件名', '物件名を書いてください。');
  const industry = INDUSTRY_BY_NAME.get(industryName);
  if (!industry) problem('種別', `種別は ${[...INDUSTRY_BY_NAME.keys()].join('・')} のどれかにしてください。`);

  const tagNames = tagText === '' ? [] : tagText.split(/[,、]/).map((t) => t.trim());
  const tags = tagNames.map((t) => TAG_BY_NAME.get(t));
  if (tags.some((t) => t === undefined)) {
    problem('タグ', `タグは一覧(${[...TAG_BY_NAME.keys()].join('・')})から選んでください。`);
  } else if (new Set(tags).size !== tags.length) {
    problem('タグ', '同じタグを2度書かないでください。');
  }

  const fame = integerOf(fameText);
  if (fame === undefined || !FAMES.includes(fame as Fame)) problem('知名度', '知名度は 1〜5 の整数にしてください。');
  const priceInMan = integerOf(priceText);
  const price = priceInMan === undefined ? NaN : priceInMan * MAN;
  if (!(price > 0 && Number.isInteger(price / MONEY_UNIT))) problem('価格(万円)', '価格は10万円単位の正の金額(万円)にしてください。');
  const ratePercent = integerOf(rateText);
  if (ratePercent === undefined || ratePercent < MIN_RATE_PERCENT) {
    problem('収益率(%)', `収益率は ${MIN_RATE_PERCENT} 以上の整数(%)にしてください。`);
  }
  const count = integerOf(countText);
  if (count === undefined || count < 1) problem('件数', '件数は1以上の整数にしてください。');
  const basis = basisOf(basisName, basisText, editionsText, problem);
  if (description === '') problem('解説', '解説を書いてください。');

  if (problems.length > 0) return { problems };
  return {
    row: {
      station,
      name,
      industry: industry!,
      tags: tags as PropertyTag[],
      fame: fame as Fame,
      price,
      ratePercent: ratePercent!,
      count: count!,
      description,
      ...(basis && { basis }),
    },
  };
}

/** 根拠の指標・根拠の値・言語版の数の列を読む。指標と値がどちらも空なら根拠なし(undefined)。 */
function basisOf(
  name: string,
  text: string,
  editionsText: string,
  problem: (column: PropertyTableColumn, message: string) => void,
): PriceBasis | undefined {
  if (name === '' && text === '') {
    if (editionsText !== '') problem('言語版の数', '言語版の数は、来訪者数を根拠にする名所だけに書きます。');
    return undefined;
  }
  const kind = BASIS_BY_NAME.get(name);
  if (!kind) {
    problem('根拠の指標', `根拠の指標は ${[...BASIS_BY_NAME.keys()].join('・')} のどれかにしてください(根拠がなければ値も空にします)。`);
    return undefined;
  }
  const value = /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
  if (!(value > 0)) problem('根拠の値', '根拠の値は正の数(来訪者数は万人/年、売上高は直近3年の平均で億ユーロ。小数でよい)にしてください。');
  if (kind === 'revenue') {
    if (editionsText !== '') problem('言語版の数', '言語版の数は、来訪者数を根拠にする名所だけに書きます(売上高の行は空にします)。');
    return value > 0 ? { kind, value } : undefined;
  }
  const editions = integerOf(editionsText);
  if (editions === undefined || editions < 1) {
    problem('言語版の数', '言語版の数(題材の記事がある Wikipedia の言語版の数)を、1以上の整数で書いてください。');
    return undefined;
  }
  return value > 0 ? { kind, value, editions } : undefined;
}

/**
 * 表の行を、物件データの表(TSV)に書き出す。parsePropertyTable の逆で、行の順はそのまま。
 * 改行は LF で、最後の行にも付ける(git の差分で1行ずつ追えるように)。
 * 文字の列にタブや改行があれば、列がずれないよう空白にする。
 */
export function serializePropertyTable(rows: readonly PropertyRow[]): string {
  const lines = rows.map((row) =>
    [
      row.station,
      row.name,
      INDUSTRY_NAMES[row.industry],
      row.tags.map((tag) => PROPERTY_TAG_NAMES[tag]).join(','),
      String(row.fame),
      String(row.price / MAN),
      String(row.ratePercent),
      String(row.count),
      row.basis ? PRICE_BASIS_NAMES[row.basis.kind] : '',
      row.basis ? String(row.basis.value) : '',
      row.basis && 'editions' in row.basis ? String(row.basis.editions) : '',
      row.description,
    ]
      .map(tsvCellText)
      .join('\t'),
  );
  return [PROPERTY_TABLE_HEADER, ...lines].map((line) => line + '\n').join('');
}

/** TSV の1つの列に書ける文字列にする: タブと改行を空白にする。 */
export function tsvCellText(text: string): string {
  return text.replace(/[\t\r\n]+/g, ' ');
}

/** 整数の文字列(先頭に - を付けてよい)なら、その数。 */
function integerOf(text: string): number | undefined {
  return /^-?\d+$/.test(text) ? Number(text) : undefined;
}

/**
 * 表の行を、駅ごとの物件にする。件数 n の行は、n 件の同一物件になる。
 * 駅の中は、価格の安い順、同じ価格なら収益率の低い順に並べる(同じなら表の行の順)。
 * ID は「駅の ID - 駅の中での番号(1始まり)」。駅は、表に初めて出てきた順に並ぶ。
 */
export function propertiesByStation(rows: readonly PropertyRow[]): Map<SquareId, Property[]> {
  const grouped = new Map<SquareId, PropertyRow[]>();
  for (const row of rows) {
    const list = grouped.get(row.station);
    if (list) list.push(row);
    else grouped.set(row.station, [row]);
  }
  const stations = new Map<SquareId, Property[]>();
  for (const [station, stationRows] of grouped) {
    const sorted = [...stationRows].sort((a, b) => a.price - b.price || a.ratePercent - b.ratePercent);
    const properties = sorted.flatMap((row) =>
      Array.from({ length: row.count }, () => ({
        name: row.name,
        industry: row.industry,
        tags: [...row.tags],
        fame: row.fame,
        price: row.price,
        ratePercent: row.ratePercent,
        description: row.description,
      })),
    );
    stations.set(
      station,
      properties.map((property, index) => ({ id: `${station}-${index + 1}`, ...property })),
    );
  }
  return stations;
}
