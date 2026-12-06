// 物件データの表(src/board/properties.tsv)を集計して、割合の目安と比べる数字を出す(報告するだけ。テストではない)。
//
//   npx vite-node scripts/property-prices/summarize.ts                              表の全体と、地域ごとの数字
//   npx vite-node scripts/property-prices/summarize.ts fr-benelux-british-isles     地域の駅だけ(scripts/board-gen/regions/<地域>/stations.json)
//   npx vite-node scripts/property-prices/summarize.ts --ranking                    名所・企業を価格順に並べ、知名度と価格の逆転を挙げる
//   npx vite-node scripts/property-prices/summarize.ts --top 30                     物件の合計額の上位の駅(カード売り場の候補)
//
// 地域を指定したときは、物件がまだない地域の駅も出す。

import { readFileSync } from 'node:fs';
import { priceStepText } from '../../src/board/price-scale';
import { parsePropertyTable, type PropertyRow } from '../../src/board/property-table';
import { INDUSTRY_NAMES, MAN, PRICE_BASIS_NAMES, PRICE_BASIS_UNITS, type SquareId } from '../../src/board/types';
import { basisRanking, fameInversions, summarizeByRegion, summarizeProperties, type PropertySummary } from './summary';

/** 地域(課題 property-rework 03〜07 の分け方)。 */
const REGIONS = ['fr-benelux-british-isles', 'germany-alps-central', 'iberia-italy-greece', 'nordic-baltic', 'east-balkans-russia'];

type Station = { id: SquareId; nameKana: string };
const stationsOf = (region: string): Station[] =>
  JSON.parse(readFileSync(new URL(`../board-gen/regions/${region}/stations.json`, import.meta.url), 'utf8')) as Station[];

const result = parsePropertyTable(readFileSync(new URL('../../src/board/properties.tsv', import.meta.url), 'utf8'));
if (!result.ok) {
  for (const p of result.problems) console.error(`${p.line}行目の${p.column}: ${p.message}`);
  process.exit(1);
}
const allRows = result.rows;

const regionStations = Object.fromEntries(REGIONS.map((region) => [region, stationsOf(region)]));
const regionOf = new Map<SquareId, string>();
const nameOf = new Map<SquareId, string>();
for (const [region, stations] of Object.entries(regionStations)) {
  for (const s of stations) {
    regionOf.set(s.id, region);
    nameOf.set(s.id, s.nameKana);
  }
}

const percent = (x: number): string => `${Math.round(x * 100)}%`;
const money = (yen: number): string => (yen >= 100_000_000 ? `${Math.round(yen / 100_000_000)}億` : `${yen / MAN}万`);
const basisText = (row: PropertyRow): string => {
  const b = row.basis!;
  return `${PRICE_BASIS_NAMES[b.kind]} ${b.value}${PRICE_BASIS_UNITS[b.kind]}${b.kind === 'revenue' ? '' : `・言語版 ${b.editions}`}`;
};

function printSummary(s: PropertySummary): void {
  const share = (n: number): string => `${n}駅(${percent(s.stations === 0 ? 0 : n / s.stations)})`;
  console.log(`駅 ${s.stations}、物件 ${s.properties}件`);
  console.log(`件数: 3件 ${share(s.stationsByCount[3])}、5件 ${share(s.stationsByCount[5])}、8件 ${share(s.stationsByCount[8])}(3件の目安は約10%)`);
  console.log(`10億以下の物件: ${percent(s.atMostOneBillionShare)}(目安は約80%)`);
  console.log(`同一物件: ${percent(s.sameShare)}`);
  console.log(`種別: ${Object.entries(s.byIndustry).map(([k, n]) => `${INDUSTRY_NAMES[k as keyof typeof INDUSTRY_NAMES]} ${n}`).join('、')}`);
  console.log(`0%とマイナスの物件: ${s.nonPositive}件(全体で10件以下)`);
  const totals = s.stationTotals;
  if (totals.length > 0) {
    const at = (q: number): number => totals[Math.min(totals.length - 1, Math.floor(q * totals.length))]!.total;
    console.log(`駅ごとの合計額: 最高 ${money(totals[0]!.total)}、上位25% ${money(at(0.25))}、中央 ${money(at(0.5))}、下位25% ${money(at(0.75))}、最低 ${money(totals.at(-1)!.total)}`);
    console.log(`合計額の上位10駅: ${totals.slice(0, 10).map((t) => `${t.station} ${money(t.total)}`).join('、')}`);
  }
}

const args = process.argv.slice(2);
if (args[0] === '--ranking') {
  const ranking = basisRanking(allRows);
  const line = (row: PropertyRow): string =>
    `${priceStepText(row.price)}\t知名度${row.fame}\t${nameOf.get(row.station) ?? row.station}\t${row.name}\t${regionOf.get(row.station) ?? '-'}\t${basisText(row)}`;
  console.log(`## 名所(${ranking.sites.length}件、価格の高い順)`);
  for (const row of ranking.sites) console.log(line(row));
  console.log(`\n## 企業(${ranking.companies.length}件、価格の高い順)`);
  for (const row of ranking.companies) console.log(line(row));
  console.log('\n## 知名度と価格の逆転(安い: 1つ下の知名度の中央値より安い / 高い: 1つ上の知名度の中央値より高い)');
  for (const x of fameInversions(allRows)) console.log(`${x.kind === 'cheap' ? '安い' : '高い'}\t中央値 ${priceStepText(x.median)}\t${line(x.row)}`);
} else if (args[0] === '--top') {
  const n = Number(args[1] ?? 30);
  const counts = new Map<SquareId, number>();
  for (const row of allRows) counts.set(row.station, (counts.get(row.station) ?? 0) + row.count);
  for (const [i, t] of summarizeProperties(allRows).stationTotals.slice(0, n).entries()) {
    console.log(`${i + 1}\t${t.station}\t${nameOf.get(t.station) ?? '-'}\t${regionOf.get(t.station) ?? '-'}\t${counts.get(t.station)}件\t${money(t.total)}`);
  }
} else if (args[0]) {
  const region = args[0];
  const stations = regionStations[region] ?? stationsOf(region);
  const have = new Set(allRows.map((r) => r.station));
  const missing = stations.filter((s) => !have.has(s.id)).map((s) => s.id);
  console.log(`地域 ${region}: 駅 ${stations.length}(物件のない駅 ${missing.length}${missing.length > 0 ? `: ${missing.join(' ')}` : ''})`);
  printSummary(summarizeByRegion(allRows, { [region]: stations.map((s) => s.id) })[region]!);
} else {
  console.log('# 全体');
  printSummary(summarizeProperties(allRows));
  const byRegion = summarizeByRegion(allRows, Object.fromEntries(REGIONS.map((r) => [r, regionStations[r]!.map((s) => s.id)])));
  for (const region of REGIONS) {
    console.log(`\n# ${region}`);
    printSummary(byRegion[region]!);
  }
}
