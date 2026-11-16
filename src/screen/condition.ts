import type { GameState } from '../engine/engine';

/** コボルトの絵文字。地図の印、社長情報、メッセージで同じものを使う。 */
export const KOBOLD_ICON = '😈';

/**
 * 社長(行動順での番号)の状態を書いたもの。コボルトが付いていることと、
 * カードの効果(休み、徐行)があと何か月か。なければ空。
 */
export function conditionLabels(state: GameState, index: number): string[] {
  const president = state.presidents[index]!;
  const labels: string[] = [];
  if (state.kobold === index) labels.push(`${KOBOLD_ICON} コボルト`);
  if (president.restMonths > 0) labels.push(`💤 休み あと${president.restMonths}か月`);
  if (president.slow) {
    labels.push(`🐢 徐行 あと${president.slow.months}か月(最大${president.slow.maxFace})`);
  }
  return labels;
}
