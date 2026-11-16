import { MONTHS, type KoboldSettings, type Month, type MonthlyAmounts } from './types';

/** テスト用: 月ごとの金額の表を作る。 */
export function monthly(candidates: (month: Month) => number[]): MonthlyAmounts {
  return Object.fromEntries(MONTHS.map((m) => [m, candidates(m)])) as MonthlyAmounts;
}

/** テスト用: 悪さをしないコボルト。悪さの抽選で乱数を使わない。 */
export const noMischief: KoboldSettings = { mischiefs: [] };
