import type { PropertyRow } from './property-table';
import { MAN, MIN_RATE_PERCENT, type SquareId } from './types';

/**
 * 物件のルールのうち、破ってはいけないもの(docs/EUsugoroku_property_rules.md の「ルールの確かめ方」)。
 * 物件データの表のテストで使う。割合の目安(10億以下が約80%など)は、ここでは確かめない。
 */

const OKU = 10_000 * MAN;

/** 10億までの価格の刻み(円)。10億以上は10億単位。 */
const SMALL_PRICE_STEPS: readonly number[] = [1000, 3000, 5000, 8000].map((man) => man * MAN).concat([1, 2, 3, 5, 8].map((oku) => oku * OKU));

/** 10億以上の価格の単位(円)。 */
const LARGE_PRICE_UNIT = 10 * OKU;

/** 価格の上限(円)。 */
const MAX_PRICE = 5000 * OKU;

/** 価格が刻みの値か: 1000万〜8億の決まった値か、10億以上5000億以下の10億単位。 */
export function isPriceStep(price: number): boolean {
  if (SMALL_PRICE_STEPS.includes(price)) return true;
  return price >= LARGE_PRICE_UNIT && price <= MAX_PRICE && Number.isInteger(price / LARGE_PRICE_UNIT);
}

/** プラスの収益率の段(%)。 */
const POSITIVE_RATE_STEPS: readonly number[] = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 300];

/** マイナスの収益率の単位(%)。 */
const NEGATIVE_RATE_UNIT = 10;

/** 収益率が段の値か: プラスの段か、0 か、−10%単位で下限(−50%)までのマイナス。 */
export function isRateStep(ratePercent: number): boolean {
  if (ratePercent === 0 || POSITIVE_RATE_STEPS.includes(ratePercent)) return true;
  return ratePercent < 0 && ratePercent >= MIN_RATE_PERCENT && Number.isInteger(ratePercent / NEGATIVE_RATE_UNIT);
}

/** 1駅の物件の件数(同一物件を含めた数)として認めるもの。 */
const STATION_PROPERTY_COUNTS: readonly number[] = [3, 5, 8];

/** 収益率が0%かマイナスの物件の、全体での上限の件数。 */
const MAX_NON_POSITIVE_RATE_PROPERTIES = 10;

/**
 * ルールを破っている箇所。
 * - price / rate: その行の価格が刻みの値でない / 収益率が段の値でない(station と name で行を示す)。
 * - count: その駅の物件の件数が3・5・8のどれでもない(actual が件数)。
 * - nonPositiveRates: 0%とマイナスの物件が、全体で上限を超えている(actual が件数)。
 */
export type PropertyRuleProblem =
  | { kind: 'price' | 'rate'; station: SquareId; name: string }
  | { kind: 'count'; station: SquareId; actual: number }
  | { kind: 'nonPositiveRates'; actual: number };

/** 物件データの表の行が、破ってはいけないルールを守っているかを確かめ、破っている箇所をすべて返す。 */
export function propertyRuleProblems(rows: readonly PropertyRow[]): PropertyRuleProblem[] {
  const problems: PropertyRuleProblem[] = [];
  for (const { station, name, price, ratePercent } of rows) {
    if (!isPriceStep(price)) problems.push({ kind: 'price', station, name });
    if (!isRateStep(ratePercent)) problems.push({ kind: 'rate', station, name });
  }
  const counts = new Map<SquareId, number>();
  for (const { station, count } of rows) counts.set(station, (counts.get(station) ?? 0) + count);
  for (const [station, actual] of counts) {
    if (!STATION_PROPERTY_COUNTS.includes(actual)) problems.push({ kind: 'count', station, actual });
  }
  const nonPositive = rows.filter((r) => r.ratePercent <= 0).reduce((sum, r) => sum + r.count, 0);
  if (nonPositive > MAX_NON_POSITIVE_RATE_PROPERTIES) problems.push({ kind: 'nonPositiveRates', actual: nonPositive });
  return problems;
}
