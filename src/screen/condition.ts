import type { President } from '../engine/engine';

/** 社長にかかっているカードの効果(休み、徐行)を、あと何か月かと合わせて書いたもの。なければ空。 */
export function conditionLabels(president: President): string[] {
  const labels: string[] = [];
  if (president.restMonths > 0) labels.push(`💤 休み あと${president.restMonths}か月`);
  if (president.slow) {
    labels.push(`🐢 徐行 あと${president.slow.months}か月(最大${president.slow.maxFace})`);
  }
  return labels;
}
