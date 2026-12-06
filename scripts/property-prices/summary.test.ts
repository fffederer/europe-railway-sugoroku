import { describe, expect, it } from 'vitest';
import { parsePropertyTable, PROPERTY_TABLE_HEADER } from '../../src/board/property-table';
import { basisRanking, fameInversions, summarizeByRegion, summarizeProperties } from './summary';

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

  it('地域ごとに集計する(地域にない駅は数えない)', () => {
    const byRegion = summarizeByRegion(ROWS, { r1: ['a'], r2: ['b', 'c'] });
    expect(byRegion.r1!.stationsByCount).toEqual({ 3: 1, 5: 0, 8: 0 });
    expect(byRegion.r2!.properties).toBe(5);
  });

  it('駅ごとの合計額を、高い順に並べる', () => {
    const summary = summarizeProperties(ROWS);
    expect(summary.stationTotals).toEqual([
      { station: 'b', total: 20 * 100_000_000 + 2 * 80_000_000 + 2 * 10_000_000 },
      { station: 'a', total: 3 * 10_000_000 },
    ]);
  });
});

// 名所(来訪者数)の行: 知名度3が3件(10・20・30億)、知名度4が3件(5・40・50億)、知名度5が1件(35億)。企業の行は別の物差し。
const SITES = rowsOf([
  'a\t名所3a\t観光\t\t3\t100000\t3\t1\t来訪者数\t1\t1\t解説。',
  'a\t名所3b\t観光\t\t3\t200000\t3\t1\t来訪者数\t1\t1\t解説。',
  'a\t名所3c\t観光\t\t3\t300000\t3\t1\t来訪者数\t1\t1\t解説。',
  'b\t名所4a\t観光\t\t4\t50000\t3\t1\t来訪者数\t1\t1\t解説。',
  'b\t名所4b\t観光\t\t4\t400000\t3\t1\t来訪者数\t1\t1\t解説。',
  'b\t名所4c\t観光\t\t4\t500000\t3\t1\t来訪者数\t1\t1\t解説。',
  'b\t名所5\t観光\t\t5\t350000\t3\t1\t来訪者数\t1\t1\t解説。',
  'c\t会社\t製造\t\t2\t9000000\t3\t1\t売上高\t1\t\t解説。',
  'c\t店\t食品\t\t5\t1000\t100\t1\t\t\t\t解説。',
]);

describe('名所・企業の価格の逆転', () => {
  it('根拠のある行を、名所と企業に分けて価格の高い順に並べる', () => {
    const ranking = basisRanking(SITES);
    expect(ranking.sites.map((r) => r.name)).toEqual(['名所4c', '名所4b', '名所5', '名所3c', '名所3b', '名所3a', '名所4a']);
    expect(ranking.companies.map((r) => r.name)).toEqual(['会社']);
  });

  it('1つ下の知名度の中央値より安い行と、1つ上の知名度の中央値より高い行を、同じ物差しの中で挙げる', () => {
    // 知名度3の中央値20億・知名度4の中央値40億・知名度5の中央値35億。
    const found = fameInversions(SITES).map((x) => `${x.row.name}:${x.kind}:${x.median / 100_000_000}`);
    // 名所4a(5億)は知名度3の中央値20億より安い。名所5(35億)は知名度4の中央値40億より安い。
    // 名所4c(50億)・名所4b(40億)は知名度5の中央値35億より高い。企業は知名度2だけなので比べない。
    expect(found.sort()).toEqual(['名所4a:cheap:20', '名所4b:dear:35', '名所4c:dear:35', '名所5:cheap:40']);
  });
});
