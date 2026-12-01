import { describe, expect, it } from 'vitest';
import { parsePropertyTable, PROPERTY_TABLE_HEADER } from '../../src/board/property-table';
import { summarizeProperties } from './summary';

function rowsOf(lines: string[]) {
  const result = parsePropertyTable([PROPERTY_TABLE_HEADER, ...lines].join('\n'));
  if (!result.ok) throw new Error(JSON.stringify(result.problems));
  return result.rows;
}

// 駅 a: 1000万×3(3件の駅)。駅 b: 1000万×2・8000万×2・20億×1(5件の駅)。
const ROWS = rowsOf([
  'a\tチーズの店\t食品\t\t2\t1000\t50\t3\t\t\t\tチーズ。',
  'b\tワインの店\t食品\tワイン\t3\t1000\t80\t2\t\t\t\tワイン。',
  'b\tぶどう畑\t農林\tワイン\t3\t8000\t-10\t2\t\t\t\tぶどう。',
  'b\t大聖堂\t文化\t\t4\t200000\t1\t1\t\t\t\t大聖堂。',
]);

describe('物件の集計', () => {
  it('駅の件数(3・5・8)ごとの駅の数と、物件の総数を数える', () => {
    const summary = summarizeProperties(ROWS);
    expect(summary.stations).toBe(2);
    expect(summary.properties).toBe(8);
    expect(summary.stationsByCount).toEqual({ 3: 1, 5: 1, 8: 0 });
  });

  it('10億以下の物件と、同一物件(件数2以上の行の物件)の割合を出す', () => {
    const summary = summarizeProperties(ROWS);
    expect(summary.atMostOneBillionShare).toBeCloseTo(7 / 8);
    expect(summary.sameShare).toBeCloseTo(7 / 8);
  });

  it('種別ごとの物件の数と、0%とマイナスの物件の数を数える', () => {
    const summary = summarizeProperties(ROWS);
    expect(summary.byIndustry).toMatchObject({ food: 5, agriculture: 2, culture: 1, tourism: 0 });
    expect(summary.nonPositive).toBe(2);
  });

  it('駅ごとの合計額を、高い順に並べる', () => {
    const summary = summarizeProperties(ROWS);
    expect(summary.stationTotals).toEqual([
      { station: 'b', total: 20 * 100_000_000 + 2 * 80_000_000 + 2 * 10_000_000 },
      { station: 'a', total: 3 * 10_000_000 },
    ]);
  });
});
