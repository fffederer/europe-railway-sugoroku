// 桃鉄2の盤面(../momotetsu-map-analysis/data/board_<area>.json)を、検査スクリプトのグラフに変換する。
// 設計ルールの数値の計算が、分析(stats_v2.py・extra_metrics.py・analyze.py)と同じ定義になっているかを確かめるのに使う。

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MetricGraph, MetricSquareKind } from '../../src/board/design-metrics';

/** 桃鉄分析のリポジトリ(このリポジトリと同じ階層にある前提)。 */
export const MOMOTETSU_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'momotetsu-map-analysis');

type MomotetsuBoard = {
  squares: { id: number; kind: string }[];
  edges: [number, number][];
};

const KINDS: Record<string, MetricSquareKind> = {
  駅マス: 'station',
  プラスマス: 'plus',
  マイナスマス: 'minus',
  カードマス: 'card',
  その他マス: 'other',
};

/** 桃鉄2の盤面の JSON を、検査スクリプトのグラフにする。 */
export function momotetsuGraph(json: string): MetricGraph {
  const board = JSON.parse(json) as MomotetsuBoard;
  return {
    squares: board.squares.map(({ id, kind }) => {
      const metricKind = KINDS[kind];
      if (!metricKind) throw new Error(`桃鉄の盤面に知らないマスの種類があります: ${kind}`);
      return { id: String(id), kind: metricKind };
    }),
    links: board.edges.map(([a, b]) => ({ a: String(a), b: String(b) })),
  };
}

/** 分析のデータ(data/<name>)を読む。分析のリポジトリがなければ undefined。 */
export function readMomotetsuData(name: string): string | undefined {
  const path = join(MOMOTETSU_ROOT, 'data', name);
  return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
}
