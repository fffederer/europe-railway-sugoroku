import { OKU } from '../../src/board/property-rules';
import type { PropertyRow } from '../../src/board/property-table';
import { INDUSTRIES, type Industry, type SquareId } from '../../src/board/types';

/**
 * 物件の集計: 割合の目安(docs/EUsugoroku_property_rules.md「ルールの確かめ方」)を、報告するための数字。
 * テストで確かめるルールではないので、目安から外れていても失敗にはしない。
 */
export type PropertySummary = {
  /** 駅の数。 */
  stations: number;
  /** 物件の数(同一物件は件数ぶん数える)。 */
  properties: number;
  /** 物件の件数(3・5・8)ごとの駅の数。 */
  stationsByCount: Record<3 | 5 | 8, number>;
  /** 10億以下の物件の割合(目安約80%)。 */
  atMostOneBillionShare: number;
  /** 同一物件(件数2以上の行)の物件の割合。 */
  sameShare: number;
  /** 種別ごとの物件の数。 */
  byIndustry: Record<Industry, number>;
  /** 収益率が0%かマイナスの物件の数。 */
  nonPositive: number;
  /** 駅ごとの物件の合計額(円)。高い順。 */
  stationTotals: { station: SquareId; total: number }[];
};

const ONE_BILLION = 10 * OKU;

/** 物件データの表の行(全体でも、地域の駅だけでもよい)を集計する。 */
export function summarizeProperties(rows: readonly PropertyRow[]): PropertySummary {
  const counts = new Map<SquareId, number>();
  const totals = new Map<SquareId, number>();
  const byIndustry = Object.fromEntries(INDUSTRIES.map((industry) => [industry, 0])) as Record<Industry, number>;
  let properties = 0;
  let atMostOneBillion = 0;
  let same = 0;
  let nonPositive = 0;
  for (const row of rows) {
    properties += row.count;
    counts.set(row.station, (counts.get(row.station) ?? 0) + row.count);
    totals.set(row.station, (totals.get(row.station) ?? 0) + row.price * row.count);
    byIndustry[row.industry] += row.count;
    if (row.price <= ONE_BILLION) atMostOneBillion += row.count;
    if (row.count >= 2) same += row.count;
    if (row.ratePercent <= 0) nonPositive += row.count;
  }
  const stationsByCount = { 3: 0, 5: 0, 8: 0 };
  for (const count of counts.values()) if (count === 3 || count === 5 || count === 8) stationsByCount[count]++;
  return {
    stations: counts.size,
    properties,
    stationsByCount,
    atMostOneBillionShare: properties === 0 ? 0 : atMostOneBillion / properties,
    sameShare: properties === 0 ? 0 : same / properties,
    byIndustry,
    nonPositive,
    stationTotals: [...totals].map(([station, total]) => ({ station, total })).sort((a, b) => b.total - a.total),
  };
}
