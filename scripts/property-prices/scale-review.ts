import { PRICE_SCALES, SITE_RANKS, priceStepText, scaledPrice, siteRankFactor, siteRankOf } from '../../src/board/price-scale';
import { INDUSTRY_NAMES, PRICE_BASIS_NAMES, PRICE_BASIS_UNITS } from '../../src/board/types';
import type { ScaleSample } from './samples';

/** 早見表に並べる根拠の値。 */
const QUICK_VISITORS: readonly number[] = [870, 600, 300, 100, 30, 10, 3, 1];
const QUICK_REVENUES: readonly number[] = [3090, 1000, 300, 100, 30, 10, 3, 1, 0.3, 0.1];

/** 名所の格の高い順。 */
const RANKS_DESC = SITE_RANKS.slice().reverse();

/** その名所の格になる、いちばん少ない言語版の数(格1は0)。 */
function minEditionsOf(rank: number): number {
  return rank === 1 ? 0 : PRICE_SCALES.visitors.rankThresholds[rank - 2]!;
}

/** 名所の格になる言語版の数の範囲(例: 「95〜129」「130〜」「〜9」)。 */
function editionsRange(rank: number): string {
  const low = rank === 1 ? '' : String(minEditionsOf(rank));
  const high = rank === 10 ? '' : String(minEditionsOf(rank + 1) - 1);
  return `${low}〜${high}`;
}

const basisText = (sample: ScaleSample): string => `${PRICE_BASIS_NAMES[sample.basis.kind]} ${sample.basis.value}${PRICE_BASIS_UNITS[sample.basis.kind]}`;

const editionsText = (sample: ScaleSample): string =>
  sample.basis.kind === 'visitors' ? `${sample.basis.editions}(格${siteRankOf(sample.basis.editions)})` : '';

/** 換算表の式と係数の説明(コードの PRICE_SCALES から)。 */
function scaleSection(): string[] {
  const { visitors, revenue } = PRICE_SCALES;
  return [
    '## 換算表',
    '',
    '価格 = 刻みに切り捨て( 5000億 × min(1, 補正した根拠の値 ÷ 頂点の値) ^ 指数 )',
    '',
    '| | 根拠の指標 | 頂点(5000億) | 指数 | 補正 |',
    '|---|---|---|---|---|',
    `| 歴史のある名所(観光・文化) | 年間来訪者数(万人) | ${visitors.apex.name}(${visitors.apex.value}万人) | ${visitors.exponent}(来訪者数に比例) | 来訪者数に名所の格の係数を掛ける(格10で×1、1段下がるごとに×${visitors.rankStep}) |`,
    `| 企業(製造・商業) | 直近3年の平均売上高(億ユーロ) | ${revenue.apex.name}(${revenue.apex.value}億ユーロ) | ${revenue.exponent}(差を詰める) | なし |`,
    '',
    '### 名所の格',
    '',
    '題材の記事がある Wikipedia の言語版の数(Wikidata のサイトリンクのうち Wikipedia の言語版)で決める。約1.38倍ごとに区切る。',
    '',
    '| 名所の格 | 言語版の数 | 来訪者数に掛ける係数 |',
    '|---:|---:|---:|',
    ...RANKS_DESC.map((rank) => `| ${rank} | ${editionsRange(rank)} | ×${siteRankFactor(rank).toFixed(2)} |`),
    '',
  ];
}

function quickTables(): string[] {
  const visitorsPrice = (value: number, rank: number): string =>
    priceStepText(scaledPrice({ kind: 'visitors', value, editions: minEditionsOf(rank) }));
  return [
    '## 早見表',
    '',
    '### 歴史のある名所',
    '',
    `| 来訪者数(${PRICE_BASIS_UNITS.visitors}) | ${RANKS_DESC.map((rank) => `格${rank}`).join(' | ')} |`,
    `|---:|${RANKS_DESC.map(() => '---:').join('|')}|`,
    ...QUICK_VISITORS.map((value) => `| ${value} | ${RANKS_DESC.map((rank) => visitorsPrice(value, rank)).join(' | ')} |`),
    '',
    '### 企業',
    '',
    `| 売上高(${PRICE_BASIS_UNITS.revenue}) | 価格 |`,
    '|---:|---:|',
    ...QUICK_REVENUES.map((value) => `| ${value} | ${priceStepText(scaledPrice({ kind: 'revenue', value }))} |`),
    '',
  ];
}

/** 代表の物件を換算表で並べた一覧(Markdown)。価格の高い順。 */
export function formatScaleReview(samples: readonly ScaleSample[]): string {
  const priced = samples
    .map((sample) => ({ sample, yen: scaledPrice(sample.basis) }))
    .sort((a, b) => b.yen - a.yen || a.sample.name.localeCompare(b.sample.name, 'ja'));
  const lines = [
    ...scaleSection(),
    ...quickTables(),
    `## 代表の物件(${samples.length}件)`,
    '',
    '来訪者数と売上高は概数(AI の知識による目安)で、照合の対象外。言語版の数は、2026-12-02 に `scripts/property-prices/editions.ts` で数えた値。',
    '',
    '| 価格 | 物件 | 駅 | 地域 | 種別 | 根拠 | 言語版の数(名所の格) | 補足 |',
    '|---:|---|---|---|---|---|---:|---|',
    ...priced.map(
      ({ sample, yen }) =>
        `| ${priceStepText(yen)} | ${sample.name} | ${sample.city} | ${sample.region} | ${INDUSTRY_NAMES[sample.industry]} | ${basisText(sample)} | ${editionsText(sample)} | ${sample.note ?? ''} |`,
    ),
    '',
  ];
  return lines.join('\n');
}
