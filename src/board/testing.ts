import { MONTHS, type Month, type MonthlyAmounts } from './types';

/** テスト用: 月ごとの金額の表を作る。 */
export function monthly(candidates: (month: Month) => number[]): MonthlyAmounts {
  return Object.fromEntries(MONTHS.map((m) => [m, candidates(m)])) as MonthlyAmounts;
}
