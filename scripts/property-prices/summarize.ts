// 物件データの表(src/board/properties.tsv)を集計して、割合の目安と比べる数字を出す(報告するだけ。テストではない)。
//
//   npx vite-node scripts/property-prices/summarize.ts                              表の全体
//   npx vite-node scripts/property-prices/summarize.ts fr-benelux-british-isles     地域の駅だけ(scripts/board-gen/regions/<地域>/stations.json)
//
// 地域を指定したときは、物件がまだない地域の駅も出す。

import { readFileSync } from 'node:fs';
import { parsePropertyTable } from '../../src/board/property-table';
import { INDUSTRY_NAMES, MAN } from '../../src/board/types';
import { summarizeProperties } from './summary';

const result = parsePropertyTable(readFileSync(new URL('../../src/board/properties.tsv', import.meta.url), 'utf8'));
if (!result.ok) {
  for (const p of result.problems) console.error(`${p.line}行目の${p.column}: ${p.message}`);
  process.exit(1);
}

const region = process.argv[2];
let rows = result.rows;
if (region) {
  const stations = JSON.parse(
    readFileSync(new URL(`../board-gen/regions/${region}/stations.json`, import.meta.url), 'utf8'),
  ) as { id: string }[];
  const ids = new Set(stations.map((s) => s.id));
  rows = rows.filter((r) => ids.has(r.station));
  const have = new Set(rows.map((r) => r.station));
  const missing = stations.filter((s) => !have.has(s.id)).map((s) => s.id);
  console.log(`地域 ${region}: 駅 ${stations.length}(物件のない駅 ${missing.length}${missing.length > 0 ? `: ${missing.join(' ')}` : ''})`);
}

const s = summarizeProperties(rows);
const percent = (x: number): string => `${Math.round(x * 100)}%`;
const share = (n: number): string => `${n}駅(${percent(s.stations === 0 ? 0 : n / s.stations)})`;
const money = (yen: number): string => (yen >= 100_000_000 ? `${Math.round(yen / 100_000_000)}億` : `${yen / MAN}万`);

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
