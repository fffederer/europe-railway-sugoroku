import type { DesignCheckRow } from '../../src/board/design-check';

/** 比較表の1列: 盤面の名前と、その盤面の設計ルールの数値(checkDesign の結果)。 */
export type DesignColumn = { title: string; rows: DesignCheckRow[] };

/**
 * 設計ルールの数値を、項目ごとに目標値と盤面ごとの値を横に並べた Markdown の表にする(盤面全体と地域の盤面を比べるため)。
 * 項目は、先の盤面の順に並べ、先の盤面にない項目はあとに足す。目標値から外れた値は太字にして ✗ を付ける。
 * 先頭の行は、盤面ごとの目標値から外れた項目の数。
 */
export function formatDesignComparison(columns: DesignColumn[]): string {
  const keyOf = (r: DesignCheckRow) => `${r.section}|${r.item}`;
  const items = new Map<string, DesignCheckRow>();
  for (const column of columns) for (const r of column.rows) if (!items.has(keyOf(r))) items.set(keyOf(r), r);
  const cell = (r: DesignCheckRow | undefined) => (r === undefined ? '' : r.ok === false ? `**${r.shown} ✗**` : r.shown);
  const failed = columns.map(({ rows }) => {
    const judged = rows.filter((r) => r.ok !== undefined);
    return `${judged.filter((r) => r.ok === false).length} / ${judged.length}`;
  });
  return [
    `| 章 | 項目 | 目標値 | ${columns.map((c) => c.title).join(' | ')} |`,
    `|---|---|---|${columns.map(() => '---|').join('')}`,
    `| 目標値から外れた項目 |  |  | ${failed.join(' | ')} |`,
    ...[...items.values()].map((item) => {
      const values = columns.map(({ rows }) => cell(rows.find((r) => keyOf(r) === keyOf(item))));
      return `| ${item.section} | ${item.item} | ${item.target} | ${values.join(' | ')} |`;
    }),
  ].join('\n');
}
