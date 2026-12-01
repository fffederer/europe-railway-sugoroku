// 物件データの表(src/board/properties.tsv)の、根拠のある行(企業と歴史のある名所)の価格を、
// 価格の換算表(src/board/price-scale.ts)で一括で計算し直して書き戻す。根拠のない行は変えない。
//
//   npx vite-node scripts/property-prices/reprice.ts           計算し直して書き戻す
//   npx vite-node scripts/property-prices/reprice.ts --dry-run 変わる行を出すだけ
//
// 換算表を直したときに使う。表が読めなければ、何も書かずに終了コード 1 で終わる。

import { readFileSync, writeFileSync } from 'node:fs';
import { priceStepText, repriceRows } from '../../src/board/price-scale';
import { parsePropertyTable, serializePropertyTable } from '../../src/board/property-table';

const TABLE_FILE = new URL('../../src/board/properties.tsv', import.meta.url);
const dryRun = process.argv.includes('--dry-run');

const result = parsePropertyTable(readFileSync(TABLE_FILE, 'utf8'));
if (!result.ok) {
  for (const p of result.problems) console.error(`${p.line}行目の${p.column}: ${p.message}`);
  process.exit(1);
}

const { rows, changes } = repriceRows(result.rows);
for (const c of changes) console.log(`${c.station}\t${c.name}\t${priceStepText(c.from)} → ${priceStepText(c.to)}`);
console.log(`根拠のある行 ${result.rows.filter((r) => r.basis).length} 件のうち、${changes.length} 件の価格が変わります。`);
if (!dryRun && changes.length > 0) {
  writeFileSync(TABLE_FILE, serializePropertyTable(rows), 'utf8');
  console.log('src/board/properties.tsv に書き戻しました。');
}
