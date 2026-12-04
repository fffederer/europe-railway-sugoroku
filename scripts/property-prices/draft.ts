// 地域の物件の下書き(.scratch/property-rework/drafts/)を、物件データの表(src/board/properties.tsv)に入れる。
// 下書きにある駅の行は、表の行を下書きで置き換える。ほかの駅の行はそのまま。
//
//   npx vite-node scripts/property-prices/draft.ts <言語版の数の一覧> <下書き>...
//   例: npx vite-node scripts/property-prices/draft.ts .scratch/property-rework/drafts/03-editions.tsv .scratch/property-rework/drafts/03-*.txt
//
// 下書きの形: 1行1物件、「|」で区切る。「#」で始まる行は読み飛ばす。
//   駅|物件名|種別|タグ(「,」区切り)|知名度|価格(万円)|収益率(%)|件数|根拠の指標|根拠の値|記事|解説
// - 記事は、照合に使う英語版 Wikipedia の記事名(表には入れない)。
// - 根拠のある行(企業と歴史のある名所)は、価格を空にし、価格の換算表(price-scale.ts)で出す。
//   来訪者数・無料の来訪者数の行の言語版の数は、言語版の数の一覧(editions.ts の出力を保存したもの)から記事名で引く。
// - 根拠のある行で収益率を空にしたときは、5章の目安で決める(rateFromScale)。
//
// 表が読めないか、下書きに読めない行があれば、何も書かずに終了コード 1 で終わる。

import { readFileSync, writeFileSync } from 'node:fs';
import { scaledPrice } from '../../src/board/price-scale';
import { OKU, propertyRuleProblems } from '../../src/board/property-rules';
import { PROPERTY_TABLE_HEADER, parsePropertyTable, serializePropertyTable, type PropertyRow } from '../../src/board/property-table';
import { PRICE_BASIS_NAMES, type Industry } from '../../src/board/types';

const TABLE_FILE = new URL('../../src/board/properties.tsv', import.meta.url);

const [editionsFile, ...draftFiles] = process.argv.slice(2);
if (!editionsFile || draftFiles.length === 0) {
  console.error('言語版の数の一覧と、下書きのファイルを指定してください。');
  process.exit(1);
}

/** editions.ts の出力(「記事名(→ 転送先)<tab>数<tab>格」)から、記事名ごとの言語版の数。 */
const editions = new Map<string, number>();
for (const line of readFileSync(editionsFile, 'utf8').split(/\r?\n/)) {
  const [label, count] = line.split('\t');
  if (!label || !count || !/^\d+$/.test(count)) continue;
  editions.set(label.replace(/\(→ .*\)$/, ''), Number(count));
}

/**
 * 根拠のある行で収益率を空にしたときに入れる値。文化は1〜2%、観光は3%(1億以下は5%)、企業は10億以下5%(5章の表)。
 * 20億以上の企業は5章では「1〜5%」だけなので、価格が高いほど低くする区切り(1000億未満3%・1000億以上2%)は、この道具で決めたもの。
 */
function rateFromScale(industry: Industry, fame: number, price: number): number {
  if (industry === 'culture') return fame >= 4 ? 2 : 1;
  if (industry === 'tourism') return price <= OKU ? 5 : 3;
  if (price <= 10 * OKU) return 5;
  if (price < 1000 * OKU) return 3;
  return 2;
}

/**
 * 根拠のある行で空にした価格・収益率に、表の検査を通すために入れておく仮の値。
 * 価格は換算表で、収益率は rateFromScale で、あとから置き換える。
 */
const PLACEHOLDER_PRICE_MAN = '1000';
const PLACEHOLDER_RATE = '1';

/** 下書きの1行: 表の行(TSV)にしたものと、収益率を空にしたか。 */
type DraftLine = { tsv: string; rateBlank: boolean };

// 下書きの行を、表の行(TSV)にしてから parsePropertyTable で読む(列の検査を表と同じにするため)。
const lines: DraftLine[] = [];
const errors: string[] = [];
for (const file of draftFiles) {
  for (const [index, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    if (line.trim() === '' || line.startsWith('#')) continue;
    const where = `${file}:${index + 1}`;
    const cells = line.split('|');
    if (cells.length !== 12) {
      errors.push(`${where}: 列は12個にしてください(いまは ${cells.length} 個)。`);
      continue;
    }
    const [station, name, industry, tags, fame, price, rate, count, basisName, basisValue, article, description] = cells as [
      string, string, string, string, string, string, string, string, string, string, string, string,
    ];
    let edition = '';
    if (basisName === PRICE_BASIS_NAMES.visitors || basisName === PRICE_BASIS_NAMES.freeVisitors) {
      const found = editions.get(article);
      if (found === undefined) errors.push(`${where}: 記事「${article}」の言語版の数が、一覧にありません。`);
      edition = String(found ?? 1);
    }
    const tableCells = [
      station, name, industry, tags, fame, price || PLACEHOLDER_PRICE_MAN, rate || PLACEHOLDER_RATE, count, basisName, basisValue, edition, description,
    ];
    lines.push({ tsv: tableCells.join('\t'), rateBlank: rate === '' });
  }
}
const parsed = parsePropertyTable([PROPERTY_TABLE_HEADER, ...lines.map((l) => l.tsv)].join('\n'));
if (!parsed.ok) for (const p of parsed.problems) errors.push(`下書きの${p.line - 1}件目の${p.column}: ${p.message}`);
if (errors.length > 0 || !parsed.ok) {
  for (const e of errors) console.error(e);
  process.exit(1);
}

// 根拠のある行は、価格を換算表で出し、収益率が空なら目安で決める。
const drafted: PropertyRow[] = parsed.rows.map((row, i) => {
  if (!row.basis) return row;
  const price = scaledPrice(row.basis);
  return { ...row, price, ratePercent: lines[i]!.rateBlank ? rateFromScale(row.industry, row.fame, price) : row.ratePercent };
});

const table = parsePropertyTable(readFileSync(TABLE_FILE, 'utf8'));
if (!table.ok) {
  for (const p of table.problems) console.error(`表の${p.line}行目の${p.column}: ${p.message}`);
  process.exit(1);
}
const stations = new Set(drafted.map((r) => r.station));
const rows = [...table.rows.filter((r) => !stations.has(r.station)), ...drafted];

for (const problem of propertyRuleProblems(drafted)) console.log('ルール違反:', JSON.stringify(problem));
writeFileSync(TABLE_FILE, serializePropertyTable(rows), 'utf8');
console.log(`下書きの ${stations.size} 駅 ${drafted.length} 行を、src/board/properties.tsv に書きました。`);
