import boardData from '../../scripts/board-gen/regions/europe/board.json';
import { BUNDLED_EVENTS } from './events';
import type { Board } from './types';
import { loadWorkingBoard, type WorkingBoardData } from './working';

/**
 * 同梱の盤面: ヨーロッパ全体の格子の盤面(約400駅・約800マス)。範囲は島国を含むヨーロッパ全域で、ロシアは欧州部、トルコはヨーロッパ側(イスタンブールとエディルネ)まで。
 * 駅の格子点・駅間のマスの並びと色・カード売り場は、盤面の生成スクリプト(scripts/board-gen)が
 * scripts/board-gen/regions/europe/board.json に書き出したものを読む(作り直すときは scripts/board-gen/run.ts)。
 * 駅の物件は物件データの表(properties.tsv)に、解説とクイズは station-info.ts に、カードの定義は cards.ts に、
 * コボルトの悪さは kobold.ts に、ランダムイベントは events.ts に、プラスマス・マイナスマスの金額は square-amounts.ts に書く。
 */

/** 同梱の盤面を読み込む。読み込む時点で整合性を検証し、問題があれば例外を投げる。 */
export function loadBundledBoard(): Board {
  return loadWorkingBoard(boardData as WorkingBoardData, BUNDLED_EVENTS);
}
