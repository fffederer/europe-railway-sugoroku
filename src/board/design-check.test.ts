import { describe, expect, it } from 'vitest';
import { checkDesign, formatDesignReport } from './design-check';
import { measureDesign, type MetricGraph, type MetricSquareKind } from './design-metrics';

/**
 * 駅 S0〜S3 を四角につなぎ、S0–S1 の間に青・赤・黄、S2–S3 の間に黄・黄を挟んだ小さな盤面。
 *
 *   S0 - 青 - 赤 - 黄 - S1
 *   |                    |
 *   S3 ---- 黄 - 黄 ---- S2
 */
function smallBoard(): MetricGraph {
  const squares: [string, MetricSquareKind][] = [
    ['S0', 'station'],
    ['b', 'plus'],
    ['r', 'minus'],
    ['y', 'card'],
    ['S1', 'station'],
    ['S2', 'station'],
    ['y2', 'card'],
    ['y3', 'card'],
    ['S3', 'station'],
  ];
  const chain = ['S0', 'b', 'r', 'y', 'S1', 'S2', 'y2', 'y3', 'S3', 'S0'];
  return {
    squares: squares.map(([id, kind]) => ({ id, kind })),
    links: chain.slice(1).map((b, i) => ({ a: chain[i]!, b })),
  };
}

describe('どこにもつながらないマスがある盤面', () => {
  it('作業中の地域の盤面(線を足す前の島の駅など)でも、計算できる', () => {
    const graph = smallBoard();
    const withIsland: MetricGraph = { ...graph, squares: [...graph.squares, { id: 'island', kind: 'station' }] };
    const metrics = measureDesign(withIsland);
    expect(metrics.loops).toBe(1);
    expect(metrics.stationShare).toBeCloseTo(5 / 10, 9);
  });
});

describe('設計ルールの目標値との比較', () => {
  const metrics = measureDesign(smallBoard());
  const rows = checkDesign(metrics);
  const row = (item: string) => {
    const found = rows.find((r) => r.item === item);
    if (!found) throw new Error(`${item} の行がない`);
    return found;
  };

  it('小さな盤面の数値を、手で数えた値どおりに計算する', () => {
    // 9マス・9本の輪。駅4・色マス5(青1・赤1・黄3)。
    expect(metrics.loops).toBe(1);
    expect(metrics.edgesPerSquare).toBe(1);
    expect(metrics.stationShare).toBeCloseTo(4 / 9, 9);
    expect(metrics.colorShare).toEqual({ plus: 0.2, minus: 0.2, card: 0.6 });
    expect(metrics.loopSize['09-12']).toBe(1);
    // 色マスの隣どうしは 青–赤・赤–黄・黄–黄 の3組で、同じ色は1組。
    expect(metrics.sameAdjacent).toBeCloseTo(1 / 3, 9);
    // 区間は 青赤黄(3色)と 黄黄(1色)。
    expect(metrics.segmentColors['3']).toEqual({ n: 1, one: 0, two: 0, three: 1 });
    expect(metrics.segmentColors['2']).toEqual({ n: 1, one: 1, two: 0, three: 0 });
  });

  it('設計ルールの各章の項目を、値と目標値と判定の行にする', () => {
    expect(rows.map((r) => r.section)).toEqual(
      expect.arrayContaining(['1', '3', '4-1', '4-2', '4-3', '4-4', '5-1', '5-2', '5-3', '5-4', '5-5', '5-6', '6', '7']),
    );
    expect(row('1マスあたりの接続の本数')).toMatchObject({ value: 1, ok: false });
    expect(row('駅マスの割合')).toMatchObject({ ok: true });
    expect(row('カードマス(黄)の割合')).toMatchObject({ ok: false });
    // 色マス3個の区間に3色がある(目標は0%)。
    expect(row('区間の色マス3個: 3色')).toMatchObject({ value: 1, ok: false });
  });

  it('違う色に移るときに、残りの2色へ色マスの割合どおりに分かれているかを比べる', () => {
    // 青の隣の色マスは赤だけ。赤と黄の割合(0.2 : 0.6)どおりなら、赤は25%。
    expect(row('青の次が青でないとき、赤である割合')).toMatchObject({ value: 1, target: '15〜35%', ok: false });
  });

  it('数えられる並びがない項目と、盤面全体の目安(駅の数・総マス数)は、判定しない', () => {
    // 色マス4個の区間はない。
    expect(row('区間の色マス4個: 1色')).toMatchObject({ ok: undefined });
    expect(row('駅の数')).toMatchObject({ value: 4, target: '約400', ok: undefined });
    expect(row('総マス数')).toMatchObject({ value: 9, target: '約1,000', ok: undefined });
  });

  it('目標値から外れた項目の数と、表を Markdown で書き出す', () => {
    const report = formatDesignReport(rows);
    const failed = rows.filter((r) => r.ok === false).length;
    expect(report).toContain(`目標値から外れた項目: ${failed}`);
    expect(report).toContain('| 5-1 | 1マスあたりの接続の本数 | 1.000 | 1.08〜1.09 | ✗ |');
  });
});
