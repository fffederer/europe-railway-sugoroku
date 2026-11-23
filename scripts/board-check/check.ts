// 盤面を検査する: 整合性・格子の検証と、設計ルール(docs/EUmap_design_rule.md)の数値の目標値との比較を、Markdown で出す。
//
//   npx vite-node scripts/board-check/check.ts <作業用の盤面.json>   作業用の盤面(格子の検証もする)
//   npx vite-node scripts/board-check/check.ts --bundled              同梱の盤面(格子の位置を持たないので、格子の検証はしない)
//   npx vite-node scripts/board-check/check.ts --momotetsu east|west  桃鉄2の盤面(設計ルールの元になった分析と比べる用)
//
// 整合性・格子の検証で問題が見つかったときは、終了コード 1 で終わる。目標値から外れた項目は報告だけする。

import { readFileSync } from 'node:fs';
import { loadBundledBoard } from '../../src/board/bundled';
import { metricGraphOf } from '../../src/board/design-metrics';
import type { WorkingBoardData } from '../../src/board/working';
import { momotetsuGraph, readMomotetsuData } from './momotetsu';
import { checkWorkingBoard, formatBoardCheck, loadLandTest, type BoardCheck } from './working-check';

/** 検査する盤面。note は表の前に添える注記。 */
type Target = BoardCheck & { title: string; note?: string };

function targetOf(args: string[]): Target {
  const [first, second] = args;
  if (first === '--bundled') {
    return { title: '同梱の盤面', graph: metricGraphOf(loadBundledBoard()), problems: [] };
  }
  if (first === '--momotetsu') {
    const area = second ?? 'east';
    const json = readMomotetsuData(`board_${area}.json`);
    if (!json) throw new Error(`桃鉄2の盤面 board_${area}.json が見つかりません(../momotetsu-map-analysis/data/)`);
    return {
      title: `桃鉄2の盤面(${area})`,
      graph: momotetsuGraph(json),
      problems: [],
      note: '桃鉄2の盤面のデータは特別な道(航路・離島への線)を区別しないので、3章の「6マス以上の区間」には特別な道も含まれる。',
    };
  }
  if (!first) throw new Error('検査する盤面を指定してください(作業用の盤面の JSON、--bundled、--momotetsu east|west)');
  const data = JSON.parse(readFileSync(first, 'utf8')) as WorkingBoardData;
  const check = checkWorkingBoard(data, loadLandTest());
  return { title: check.graph.squares.length > 0 ? `作業用の盤面(${first})` : first, ...check };
}

function main(): void {
  const target = targetOf(process.argv.slice(2));
  const lines = [`# 盤面の検査: ${target.title}`, ''];
  if (target.note) lines.push(`注: ${target.note}`, '');
  lines.push(...formatBoardCheck(target));
  console.log(lines.join('\n'));
  if (target.problems.length > 0) process.exitCode = 1;
}

main();
