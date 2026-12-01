import type { PropertyRow, PropertyTableColumn } from './property-table';
import { MAN, MIN_RATE_PERCENT, type Industry, type SquareId } from './types';

/**
 * 物件のルールのうち、破ってはいけないもの(docs/EUsugoroku_property_rules.md の「ルールの確かめ方」)。
 * 物件データの表のテストで使う。割合の目安(10億以下が約80%など)は、ここでは確かめない。
 */

/** 1億円。 */
export const OKU = 10_000 * MAN;

/** 10億までの価格の刻み(円)。10億以上は10億単位。 */
const SMALL_PRICE_STEPS: readonly number[] = [1000, 3000, 5000, 8000].map((man) => man * MAN).concat([1, 2, 3, 5, 8].map((oku) => oku * OKU));

/** 10億以上の価格の単位(円)。 */
const LARGE_PRICE_UNIT = 10 * OKU;

/** 価格の上限(円)。 */
export const MAX_PRICE = 5000 * OKU;

/** 価格が刻みの値か: 1000万〜8億の決まった値か、10億以上5000億以下の10億単位。 */
export function isPriceStep(price: number): boolean {
  if (SMALL_PRICE_STEPS.includes(price)) return true;
  return price >= LARGE_PRICE_UNIT && price <= MAX_PRICE && Number.isInteger(price / LARGE_PRICE_UNIT);
}

/** プラスの収益率の段(%)。 */
export const POSITIVE_RATE_STEPS: readonly number[] = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 300];

/** マイナスの収益率の単位(%)。 */
const NEGATIVE_RATE_UNIT = 10;

/** 収益率が段の値か: プラスの段か、0 か、−10%単位で下限(−50%)までのマイナス。 */
export function isRateStep(ratePercent: number): boolean {
  if (ratePercent === 0 || POSITIVE_RATE_STEPS.includes(ratePercent)) return true;
  return ratePercent < 0 && ratePercent >= MIN_RATE_PERCENT && Number.isInteger(ratePercent / NEGATIVE_RATE_UNIT);
}

/** 価格の刻みの値(円)を、安い順にすべて並べたもの。表の編集画面の入力の候補に使う。 */
export const PRICE_STEPS: readonly number[] = [
  ...SMALL_PRICE_STEPS,
  ...Array.from({ length: MAX_PRICE / LARGE_PRICE_UNIT }, (_, i) => (i + 1) * LARGE_PRICE_UNIT),
];

/** 価格(円)を、それ以下でいちばん高い刻みの値にする(切り捨て)。1000万より安ければ1000万、上限より高ければ上限。 */
export function floorToPriceStep(price: number): number {
  let step = PRICE_STEPS[0]!;
  for (const candidate of PRICE_STEPS) {
    if (candidate > price) break;
    step = candidate;
  }
  return step;
}

/** 収益率の段の値(%)を、低い順にすべて並べたもの。表の編集画面の入力の候補に使う。 */
export const RATE_STEPS: readonly number[] = [
  ...Array.from({ length: -MIN_RATE_PERCENT / NEGATIVE_RATE_UNIT }, (_, i) => MIN_RATE_PERCENT + i * NEGATIVE_RATE_UNIT),
  0,
  ...POSITIVE_RATE_STEPS,
];

/** 1駅の物件の件数(同一物件を含めた数)として認めるもの。 */
export const STATION_PROPERTY_COUNTS: readonly number[] = [3, 5, 8];

/** 収益率が0%かマイナスの物件の、全体での上限の件数。 */
export const MAX_NON_POSITIVE_RATE_PROPERTIES = 10;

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

/** 同一物件をこの件数以上並べた駅は、1件ずつの収益率を高くしてよい(5章)。 */
const SAME_PROPERTY_HIGH_RATE_COUNT = 4;

/** 店(〜屋・〜店・〜亭など)になりうる種別。3000万〜1億の店は、50〜100%のまま(5章)。 */
const SHOP_INDUSTRIES: readonly Industry[] = ['food', 'commerce'];

/**
 * 目安から外れた値への警告(表の編集画面で示す)。破ってはいけないルールではないので、警告があっても保存できる。
 * column は警告を出す列。
 */
export type PropertyWarning = { column: PropertyTableColumn; message: string };

/** 物件データの表の1行が、収益率・価格の目安(docs/EUsugoroku_property_rules.md 5章)から外れていれば、警告を返す。 */
export function propertyWarnings(row: PropertyRow): PropertyWarning[] {
  const warnings: PropertyWarning[] = [];
  const rate = (message: string): void => void warnings.push({ column: '収益率(%)', message });
  const { industry, price, ratePercent, count } = row;
  if (industry === 'food' && price > OKU) warnings.push({ column: '価格(万円)', message: '食品は知名度が高くても1000万〜1億が目安です。' });
  if (count > 1 && price >= 100 * OKU) warnings.push({ column: '件数', message: '同一物件にするのは、100億未満の物件だけです。' });
  // 0%とマイナスは演出として置くもので、目安の対象にしない(件数の上限はルールで確かめる)。
  if (ratePercent <= 0) return warnings;
  if (industry === 'culture') {
    if (ratePercent > 2) rate('文化の施設の収益率は1〜2%が目安です。');
  } else if (price === 1000 * MAN) {
    if (ratePercent < 50) rate('1000万の店の収益率は50〜100%が目安です(地元の名物50%・国内で有名80%・ヨーロッパ中で有名以上100%)。');
    else if (ratePercent > 100) rate('1000万で150%以上は、話題性のある珍しい名物だけです。そうした名物か確かめてください。');
  } else if (price <= 10 * OKU && count >= SAME_PROPERTY_HIGH_RATE_COUNT) {
    // 4件以上並べた同一物件: 店は80〜100%、畑・農場、漁・市場は15〜50%。
    const shop = SHOP_INDUSTRIES.includes(industry) && price <= OKU;
    if (ratePercent > (shop ? 100 : 50)) rate(`4件以上の同一物件は、${shop ? '店で80〜100%' : '畑・農場、漁・市場で15〜50%'}が目安です。`);
  } else if (price <= OKU) {
    const shop = SHOP_INDUSTRIES.includes(industry) && ratePercent >= 50 && ratePercent <= 100;
    if (ratePercent >= 15 && !shop) rate('3000万〜1億で15%以上は、店(食品・商業で50〜100%)・4件以上の同一物件・当たり物件だけにします。');
  } else if (price <= 10 * OKU) {
    if (industry === 'tourism' && ratePercent >= 10) rate('2億〜10億の観光は3%が目安で、10%以上は当たり物件だけにします。');
    else if (ratePercent >= 15) rate('2億〜10億は5%が目安で、15%以上は当たり物件だけにします。');
  } else if (ratePercent >= 10) {
    rate('20億以上は1〜5%が目安で、10%以上は当たり物件だけにします。');
  }
  return warnings;
}
