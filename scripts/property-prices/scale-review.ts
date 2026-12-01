import { PRICE_SCALES, priceStepText, scaledPrice } from '../../src/board/price-scale';
import { FAMES, INDUSTRY_NAMES, PRICE_BASIS_NAMES, PRICE_BASIS_UNITS, type Fame, type PriceBasisKind } from '../../src/board/types';
import type { ScaleSample } from './samples';

/** 早見表に並べる根拠の値。 */
const QUICK_VALUES: Record<PriceBasisKind, readonly number[]> = {
  visitors: [1200, 600, 300, 100, 30, 10, 3, 1],
  revenue: [3200, 1000, 300, 100, 30, 10, 3, 1, 0.3, 0.1],
};

const price = priceStepText;

const basisText = (sample: ScaleSample): string => `${PRICE_BASIS_NAMES[sample.basis.kind]} ${sample.basis.value}${PRICE_BASIS_UNITS[sample.basis.kind]}`;

/** 換算表の式と係数の説明(コードの PRICE_SCALES から)。 */
function scaleSection(): string[] {
  const { visitors, revenue } = PRICE_SCALES;
  const factors = FAMES.slice()
    .reverse()
    .map((fame) => `${fame}: ×${visitors.fameFactors![fame]}`)
    .join('、');
  return [
    '## 換算表',
    '',
    '価格 = 刻みに切り捨て( 5000億 × min(1, 補正した根拠の値 ÷ 頂点の値) ^ 指数 )',
    '',
    '| | 根拠の指標 | 頂点(5000億) | 指数 | 補正 |',
    '|---|---|---|---|---|',
    `| 歴史のある名所(観光・文化) | 年間来訪者数(万人) | ${visitors.apex.name}(${visitors.apex.value}万人) | ${visitors.exponent}(来訪者数に比例) | 来訪者数に知名度の係数を掛ける(${factors}) |`,
    `| 企業(製造・商業) | 年間の売上高(億ユーロ) | ${revenue.apex.name}(${revenue.apex.value}億ユーロ) | ${revenue.exponent}(差を詰める) | なし |`,
    '',
  ];
}

function quickTable(kind: PriceBasisKind): string[] {
  const unit = PRICE_BASIS_UNITS[kind];
  if (kind === 'visitors') {
    const fames = FAMES.slice().reverse();
    return [
      `| 来訪者数(${unit}) | ${fames.map((f) => `知名度${f}`).join(' | ')} |`,
      `|---:|${fames.map(() => '---:').join('|')}|`,
      ...QUICK_VALUES.visitors.map((value) => `| ${value} | ${fames.map((fame) => price(scaledPrice({ kind, value }, fame))).join(' | ')} |`),
    ];
  }
  return [
    `| 売上高(${unit}) | 価格 |`,
    '|---:|---:|',
    ...QUICK_VALUES.revenue.map((value) => `| ${value} | ${price(scaledPrice({ kind, value }, 5 as Fame))} |`),
  ];
}

/** 代表の物件を換算表で並べた一覧(Markdown)。価格の高い順。 */
export function formatScaleReview(samples: readonly ScaleSample[]): string {
  const priced = samples
    .map((sample) => ({ sample, price: scaledPrice(sample.basis, sample.fame) }))
    .sort((a, b) => b.price - a.price || a.sample.name.localeCompare(b.sample.name, 'ja'));
  const lines = [
    ...scaleSection(),
    '## 早見表',
    '',
    '### 歴史のある名所',
    '',
    ...quickTable('visitors'),
    '',
    '### 企業',
    '',
    ...quickTable('revenue'),
    '',
    `## 代表の物件(${samples.length}件)`,
    '',
    '根拠の値は概数(AI の知識による 2023〜2024年ごろの目安)で、照合の対象外。',
    '',
    '| 価格 | 物件 | 駅 | 地域 | 種別 | 知名度 | 根拠 | 補足 |',
    '|---:|---|---|---|---|---:|---|---|',
    ...priced.map(
      ({ sample, price: yen }) =>
        `| ${price(yen)} | ${sample.name} | ${sample.city} | ${sample.region} | ${INDUSTRY_NAMES[sample.industry]} | ${sample.fame} | ${basisText(sample)} | ${sample.note ?? ''} |`,
    ),
    '',
  ];
  return lines.join('\n');
}
