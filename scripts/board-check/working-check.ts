import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { checkDesign, formatDesignReport } from '../../src/board/design-check';
import { measureDesign, metricGraphOf, type MetricGraph } from '../../src/board/design-metrics';
import { validateGridBoard, type GridPoint } from '../../src/board/grid';
import { landTestOf, type LandAtlas } from '../../src/board/land';
import { loadRegionalWorkingBoard, type WorkingBoardData } from '../../src/board/working';

/** 地図の表示と同じ海岸線・国境のデータ(world-atlas の countries-50m.json)を読む。 */
export function readMapAtlas<T = LandAtlas>(): T {
  const path = createRequire(import.meta.url).resolve('world-atlas/countries-50m.json');
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

/** 地図の表示と同じ海岸線のデータで、格子点が陸にあるかを答える関数。 */
export function loadLandTest(): (point: GridPoint) => boolean {
  return landTestOf(readMapAtlas());
}

/** 盤面の検査の結果: 整合性・格子の検証で見つかった問題と、設計ルールの数値を計算する盤面。 */
export type BoardCheck = { problems: string[]; graph: MetricGraph };

/**
 * 作業用の盤面を、整合性と格子の検証にかける。整合性の問題が、地域ごとの盤面で航路を足すまで避けられないもの
 * (行けないマス・航路のない港の駅)だけなら、それを報告したうえで数値を計算する。
 * ほかの整合性の問題があれば、数値は計算しない(graph が空)。
 */
export function checkWorkingBoard(data: WorkingBoardData, isLand: (point: GridPoint) => boolean): BoardCheck {
  let loaded;
  try {
    loaded = loadRegionalWorkingBoard(data);
  } catch (error) {
    // 整合性の問題は、読み込みの例外として報告する。
    return { graph: { squares: [], links: [] }, problems: [(error as Error).message] };
  }
  const { board, problems } = loaded;
  return {
    problems: [...problems, ...validateGridBoard(board, isLand)].map((p) => `${p.code}: ${p.subject}`),
    graph: metricGraphOf(board),
  };
}

/** 検査の結果を、Markdown の節(検証で見つかった問題と、設計ルールの数値の表)にする。 */
export function formatBoardCheck({ problems, graph }: BoardCheck): string[] {
  const lines: string[] = [];
  if (problems.length > 0) {
    lines.push(`## 検証で見つかった問題(${problems.length})`, '', ...problems.map((p) => `- ${p}`), '');
  }
  if (graph.squares.length > 0) {
    lines.push('## 設計ルールの数値', '', formatDesignReport(checkDesign(measureDesign(graph))), '');
  }
  return lines;
}
