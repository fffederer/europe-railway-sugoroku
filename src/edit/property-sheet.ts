import { priceScaleWarnings } from '../board/price-scale';
import {
  MAX_NON_POSITIVE_RATE_PROPERTIES,
  POSITIVE_RATE_STEPS,
  STATION_PROPERTY_COUNTS,
  isPriceStep,
  isRateStep,
  propertyRuleProblems,
  propertyWarnings,
} from '../board/property-rules';
import {
  PROPERTY_TABLE_COLUMNS,
  PROPERTY_TABLE_HEADER,
  parsePropertyTable,
  tsvCellText,
  type PropertyRow,
  type PropertyTableColumn,
} from '../board/property-table';
import { MIN_RATE_PERCENT } from '../board/types';

/**
 * 物件の表の編集画面(開発用)で編集する表。物件データの表(TSV)の1行を、列の名前で引ける文字列のセルとして持つ。
 * 編集の途中は不正な値も持てるようにし、checkPropertySheet で確かめてから、物件データの表として保存する。
 */
export type SheetRow = Record<PropertyTableColumn, string>;

/**
 * 開発用サーバーで、物件データの表(src/board/properties.tsv)を読み書きする口(vite.config.ts)。
 * GET で表の文字列を返し、PUT で受け取った文字列を書き込む。
 */
export const PROPERTY_TABLE_ENDPOINT = '/__dev/property-table';

/**
 * 表の問題。row は表の行の番号(0始まり、表全体の問題なら null)、column は列の名前(行全体なら null)。
 * - error: 物件データの表として読めない値(保存すると盤面が読み込めなくなるので、保存できない)。
 * - rule: テストで確かめる、破ってはいけないルールに反する値(保存はできるが、テストが通らない)。
 * - warning: 目安から外れた値(保存してよい)。
 */
export type SheetIssue = {
  row: number | null;
  column: PropertyTableColumn | null;
  level: 'error' | 'rule' | 'warning';
  message: string;
};

/** 表を確かめた結果。table は保存する物件データの表の行で、error があれば null。 */
export type SheetCheck = { issues: SheetIssue[]; table: PropertyRow[] | null };

/**
 * 物件データの表(TSV)を、編集する表にする。読めない値があっても、そのままのセルで読む(編集画面で直せるように)。
 * 列が足りない行は空のセルで補い、多すぎる行は余りを解説の列につなぐ。
 */
export function sheetRowsOf(text: string): { ok: true; rows: SheetRow[] } | { ok: false; message: string } {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== PROPERTY_TABLE_HEADER) {
    return { ok: false, message: `見出しの行が「${PROPERTY_TABLE_COLUMNS.join('・')}」をタブで区切ったものではありません。` };
  }
  const rows = lines
    .slice(1)
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const values = line.split('\t');
      const last = PROPERTY_TABLE_COLUMNS.length - 1;
      const fitted = [...values.slice(0, last), values.slice(last).join(' ')];
      return Object.fromEntries(PROPERTY_TABLE_COLUMNS.map((column, i) => [column, fitted[i] ?? ''])) as SheetRow;
    });
  return { ok: true, rows };
}

/** 編集する表を確かめる。stations は盤面にある駅の ID。 */
export function checkPropertySheet(rows: readonly SheetRow[], stations: ReadonlySet<string>): SheetCheck {
  const issues: SheetIssue[] = [];
  const parsedRows: { index: number; row: PropertyRow }[] = [];
  rows.forEach((cells, index) => {
    const line = PROPERTY_TABLE_COLUMNS.map((column) => tsvCellText(cells[column])).join('\t');
    const result = parsePropertyTable(`${PROPERTY_TABLE_HEADER}\n${line}`);
    const station = cells.駅ID.trim();
    if (station !== '' && !stations.has(station)) {
      issues.push({ row: index, column: '駅ID', level: 'error', message: `駅「${station}」は盤面にありません。` });
    }
    if (result.ok) {
      parsedRows.push({ index, row: result.rows[0]! });
      return;
    }
    for (const problem of result.problems) {
      issues.push({ row: index, column: problem.column === '行全体' ? null : problem.column, level: 'error', message: problem.message });
    }
  });
  const hasError = issues.length > 0;
  issues.push(...ruleIssues(parsedRows));
  for (const { index, row } of parsedRows) {
    for (const warning of [...propertyWarnings(row), ...priceScaleWarnings(row)]) issues.push({ row: index, level: 'warning', ...warning });
  }
  return { issues, table: hasError ? null : parsedRows.map((r) => r.row) };
}

/** 読めた行について、破ってはいけないルール(property-rules.ts)に反する箇所。 */
function ruleIssues(parsedRows: readonly { index: number; row: PropertyRow }[]): SheetIssue[] {
  const issues: SheetIssue[] = [];
  const rule = (row: number | null, column: PropertyTableColumn | null, message: string): void =>
    void issues.push({ row, column, level: 'rule', message });
  for (const { index, row } of parsedRows) {
    if (!isPriceStep(row.price)) rule(index, '価格(万円)', PRICE_STEP_MESSAGE);
    if (!isRateStep(row.ratePercent)) rule(index, '収益率(%)', RATE_STEP_MESSAGE);
  }
  // 駅の件数と、0%とマイナスの件数は、表全体の数え方(propertyRuleProblems)に合わせる。
  for (const problem of propertyRuleProblems(parsedRows.map((r) => r.row))) {
    if (problem.kind === 'count') {
      const message = `この駅の物件は、同一物件を含めて ${problem.actual} 件です。${STATION_PROPERTY_COUNTS.join('・')}件のどれかにしてください。`;
      for (const { index, row } of parsedRows) if (row.station === problem.station) rule(index, '件数', message);
    } else if (problem.kind === 'nonPositiveRates') {
      const message = `0%とマイナスの物件が、全体で ${problem.actual} 件あります。${MAX_NON_POSITIVE_RATE_PROPERTIES}件以下にしてください。`;
      rule(null, null, message);
      for (const { index, row } of parsedRows) if (row.ratePercent <= 0) rule(index, '収益率(%)', message);
    }
  }
  return issues;
}

const PRICE_STEP_MESSAGE = '価格は刻みの値(1000万・3000万・5000万・8000万・1億・2億・3億・5億・8億、10億以上は10億単位で5000億まで)にしてください。';

const RATE_STEP_MESSAGE = `収益率は段の値(${POSITIVE_RATE_STEPS.join('・')}%、0%、−10%単位で${MIN_RATE_PERCENT}%まで)にしてください。`;
