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

/** 地域ごとに集計する。regions は地域名から駅の一覧。どの地域にもない駅の行は数えない。 */
export function summarizeByRegion(
  rows: readonly PropertyRow[],
  regions: Readonly<Record<string, readonly SquareId[]>>,
): Record<string, PropertySummary> {
  return Object.fromEntries(
    Object.entries(regions).map(([region, stations]) => {
      const ids = new Set(stations);
      return [region, summarizeProperties(rows.filter((r) => ids.has(r.station)))];
    }),
  );
}

/** 根拠のある行(換算表で価格を出す行)を、名所(来訪者数)と企業(売上高)に分けて、価格の高い順に並べたもの。 */
export type BasisRanking = { sites: PropertyRow[]; companies: PropertyRow[] };

export function basisRanking(rows: readonly PropertyRow[]): BasisRanking {
  const byPrice = (a: PropertyRow, b: PropertyRow): number => b.price - a.price;
  return {
    sites: rows.filter((r) => r.basis && r.basis.kind !== 'revenue').sort(byPrice),
    companies: rows.filter((r) => r.basis?.kind === 'revenue').sort(byPrice),
  };
}

/**
 * 知名度と価格の逆転: 名所・企業それぞれの物差しの中で、
 * 1つ下の知名度の行の価格の中央値より安い行(cheap)と、1つ上の知名度の行の価格の中央値より高い行(dear)。
 * median は比べた中央値(円)。地域をまたいだ価格の釣り合いを確かめるための手がかりで、逆転がそのまま誤りとは限らない
 * (価格は知名度ではなく根拠の値で決めるため)。
 */
export type FameInversion = { row: PropertyRow; kind: 'cheap' | 'dear'; median: number };

export function fameInversions(rows: readonly PropertyRow[]): FameInversion[] {
  const ranking = basisRanking(rows);
  return [ranking.sites, ranking.companies].flatMap((group) => {
    const medians = new Map<number, number>();
    for (const fame of new Set(group.map((r) => r.fame))) {
      const prices = group.filter((r) => r.fame === fame).map((r) => r.price).sort((a, b) => a - b);
      medians.set(fame, prices[Math.floor(prices.length / 2)]!);
    }
    return group.flatMap((row): FameInversion[] => {
      const below = medians.get(row.fame - 1);
      const above = medians.get(row.fame + 1);
      if (below !== undefined && row.price < below) return [{ row, kind: 'cheap', median: below }];
      if (above !== undefined && row.price > above) return [{ row, kind: 'dear', median: above }];
      return [];
    });
  });
}
