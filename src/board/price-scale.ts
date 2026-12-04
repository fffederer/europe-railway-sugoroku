import type { PropertyRow } from './property-table';
import { MAX_PRICE, floorToPriceStep, type PropertyWarning } from './property-rules';
import { INDUSTRY_NAMES, MAN, type Industry, type PriceBasis, type SquareId } from './types';

/**
 * 価格の換算表: 企業と歴史のある名所の価格を、地域をまたいで同じ物差しで決める(docs/EUsugoroku_property_rules.md 5章)。
 *
 * 根拠の値(名所は年間来訪者数、企業は直近3年の平均売上高)を頂点の物件の値と比べ、その比に指数を掛けて5000億に掛け、
 * 価格の刻みに切り捨てる。頂点より大きい値は5000億で頭打ち。
 *
 *   価格 = 刻みに切り捨て( 5000億 × min(1, 補正した根拠の値 ÷ 頂点の値) ^ 指数 )
 *
 * - 名所: 補正した根拠の値 = 来訪者数 × 名所の格の係数。指数1(来訪者数に比例)。
 *   名所の格は、題材の記事がある Wikipedia の言語版の数から決める10段階(siteRankOf)。格が1段下がるごとに係数に rankStep を掛ける。
 * - 企業: 補正なし。指数0.7(売上高の差は名所の来訪者数より桁が広いので、大企業と中小企業の差を詰める)。
 *
 * 換算表を直したら、scripts/property-prices/reprice.ts で全物件の価格を計算し直す。
 */

/** 頂点の物件: 根拠の値がこれ以上なら5000億。value の単位は PRICE_BASIS_UNITS。 */
export type ScaleApex = { station: SquareId; name: string; value: number };

export type PriceScale = {
  apex: ScaleApex;
  /** 頂点との比に掛ける指数。1なら比例、1より小さいほど差を詰める。 */
  exponent: number;
  /** この指標を使う種別(名所は観光・文化、企業は製造・商業)。 */
  industries: readonly Industry[];
};

/** 名所の換算表: 名所の格の決め方を持つ。 */
export type SiteScale = PriceScale & {
  /** 名所の格2〜10になる、言語版の数の下限(小さい順に9つ)。これより少なければ格1。 */
  rankThresholds: readonly number[];
  /** 名所の格が1段下がるごとに、係数に掛ける割合。 */
  rankStep: number;
  /** 無料の名所の来訪者数に掛ける係数。通り抜け・礼拝・くり返しの訪問を含み、有料の入場者数と同じ重みにならないため。 */
  freeFactor: number;
};

/** 名所の格: 1〜10。 */
export const SITE_RANKS: readonly number[] = Array.from({ length: 10 }, (_, i) => i + 1);

export const PRICE_SCALES: { visitors: SiteScale; revenue: PriceScale } = {
  visitors: {
    // 来訪者数は概数(ルーヴル美術館で年約870万人。歴史のある名所で最多)。
    apex: { station: 'paris', name: 'ルーヴル美術館', value: 870 },
    exponent: 1,
    industries: ['tourism', 'culture'],
    // 言語版の数は、世界的な名所(エッフェル塔・ルーヴル美術館で約160〜180)から地元の名所(10〜20)まで約1.38倍ごとに区切る。
    rankThresholds: [10, 14, 19, 26, 36, 50, 70, 95, 130],
    rankStep: 0.9,
    freeFactor: 0.5,
  },
  revenue: {
    // 売上高は概数(フォルクスワーゲン・グループの2022〜2024年の平均で約3090億ユーロ。ヨーロッパの企業で最大級)。
    apex: { station: 'wolfsburg', name: 'フォルクスワーゲンの自動車工場', value: 3090 },
    exponent: 0.7,
    industries: ['manufacturing', 'commerce'],
  },
};

/** 言語版の数から、名所の格(1〜10)を出す。 */
export function siteRankOf(editions: number): number {
  return 1 + PRICE_SCALES.visitors.rankThresholds.filter((threshold) => editions >= threshold).length;
}

/** 名所の格の係数: 格10を1とし、1段下がるごとに rankStep を掛ける。 */
export function siteRankFactor(rank: number): number {
  return PRICE_SCALES.visitors.rankStep ** (10 - rank);
}

/** 根拠の値から、換算表の価格(円、刻みの値)を出す。 */
export function scaledPrice(basis: PriceBasis): number {
  const scale = scaleOf(basis);
  const value =
    basis.kind === 'revenue'
      ? basis.value
      : basis.value * (basis.kind === 'freeVisitors' ? PRICE_SCALES.visitors.freeFactor : 1) * siteRankFactor(siteRankOf(basis.editions));
  const ratio = Math.min(1, value / scale.apex.value);
  return floorToPriceStep(MAX_PRICE * ratio ** scale.exponent);
}

/** 根拠に使う換算表(無料の来訪者数は名所の換算表)。 */
function scaleOf(basis: PriceBasis): PriceScale {
  return basis.kind === 'revenue' ? PRICE_SCALES.revenue : PRICE_SCALES.visitors;
}

/** 換算表で価格を変えた行。from / to は円。 */
export type PriceChange = { station: SquareId; name: string; from: number; to: number };

/** 根拠のある行の価格を、換算表の価格にする。根拠のない行と行の順はそのまま。元の行は変えない。 */
export function repriceRows(rows: readonly PropertyRow[]): { rows: PropertyRow[]; changes: PriceChange[] } {
  const changes: PriceChange[] = [];
  const repriced = rows.map((row) => {
    const price = differingScaledPrice(row);
    if (price === undefined) return row;
    changes.push({ station: row.station, name: row.name, from: row.price, to: price });
    return { ...row, price };
  });
  return { rows: repriced, changes };
}

/** 根拠のある行で、価格が換算表の価格と違えば、換算表の価格(円)。 */
function differingScaledPrice(row: PropertyRow): number | undefined {
  if (!row.basis) return undefined;
  const price = scaledPrice(row.basis);
  return price === row.price ? undefined : price;
}

/**
 * 根拠のある行への警告(表の編集画面で示す。価格を一括で直すのは reprice.ts)。
 * - 根拠の指標が種別に合わない(来訪者数は観光・文化、売上高は製造・商業)。
 * - 価格が換算表の価格と違う。
 */
export function priceScaleWarnings(row: PropertyRow): PropertyWarning[] {
  if (!row.basis) return [];
  const warnings: PropertyWarning[] = [];
  const { industries } = scaleOf(row.basis);
  if (!industries.includes(row.industry)) {
    const names = industries.map((industry) => INDUSTRY_NAMES[industry]).join('・');
    warnings.push({ column: '根拠の指標', message: `この根拠の指標は${names}の物件に使います(ほかの種別は換算表を使わず、根拠を空にします)。` });
  }
  const price = differingScaledPrice(row);
  if (price !== undefined) {
    warnings.push({ column: '価格(万円)', message: `換算表(根拠の値から出す価格)では ${price / MAN}万円(${priceStepText(price)})です。` });
  }
  return warnings;
}

/** 刻みの値の価格(円)を「5000億」「8000万」の形にする(刻みの値は億か万で割り切れる)。 */
export function priceStepText(price: number): string {
  const man = price / MAN;
  return man >= 10_000 ? `${man / 10_000}億` : `${man}万`;
}
