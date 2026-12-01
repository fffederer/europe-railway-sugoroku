// 名所の題材の、英語版 Wikipedia の記事名から、言語版の数(題材の記事がある Wikipedia の言語版の数)と名所の格を出す。
// 物件データの表の「言語版の数」の列に書く値を調べるときに使う。
//
//   npx vite-node scripts/property-prices/editions.ts "Eiffel Tower" "Colosseum" ...   記事名を並べる
//   npx vite-node scripts/property-prices/editions.ts --samples                          代表の物件(samples.ts)の名所
//
// 英語版 Wikipedia の API で転送先の記事名を解決してから、Wikidata の API で数える。どちらも50件ずつまとめて問い合わせ、
// 問い合わせの間は1秒あける。転送された記事名は、転送先の記事名も出す。記事が見つからない名前は「見つからない」と出す。

import { siteRankOf } from '../../src/board/price-scale';
import { wikipediaEditionCount } from './editions-count';
import { SCALE_SAMPLES } from './samples';

const WIKIPEDIA_API = 'https://en.wikipedia.org/w/api.php';
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const USER_AGENT = 'europe-railway-sugoroku-data-tool/0.1';
const BATCH = 50;

type Entity = { sitelinks?: Record<string, { title: string }> };
type Rename = { from: string; to: string };

let requests = 0;

/** API に問い合わせる(2回目からは1秒あける)。 */
async function getJson<T>(api: string, params: Record<string, string>): Promise<T> {
  if (requests++ > 0) await new Promise((resolve) => setTimeout(resolve, 1000));
  const query = new URLSearchParams({ ...params, format: 'json', formatversion: '2' });
  const response = await fetch(`${api}?${query}`, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${api} が ${response.status} を返しました。時間をおいて試してください。`);
  const json = (await response.json()) as T & { error?: { info: string } };
  if (json.error) throw new Error(`${api} がエラーを返しました: ${json.error.info}`);
  return json;
}

/** 記事名を、表記の正規化と転送をたどった先の記事名にする。 */
async function resolveTitles(titles: readonly string[]): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  for (let i = 0; i < titles.length; i += BATCH) {
    const batch = titles.slice(i, i + BATCH);
    const json = await getJson<{ query: { normalized?: Rename[]; redirects?: Rename[] } }>(WIKIPEDIA_API, {
      action: 'query',
      titles: batch.join('|'),
      redirects: '1',
    });
    const next = new Map<string, string>();
    for (const { from, to } of [...(json.query.normalized ?? []), ...(json.query.redirects ?? [])]) next.set(from, to);
    for (const title of batch) {
      let current = title;
      for (let hops = 0; next.has(current) && hops < 5; hops++) current = next.get(current)!;
      resolved.set(title, current);
    }
  }
  return resolved;
}

/** 記事名(転送先)ごとの言語版の数。 */
async function editionCounts(titles: readonly string[]): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (let i = 0; i < titles.length; i += BATCH) {
    const json = await getJson<{ entities: Record<string, Entity> }>(WIKIDATA_API, {
      action: 'wbgetentities',
      sites: 'enwiki',
      titles: titles.slice(i, i + BATCH).join('|'),
      props: 'sitelinks',
    });
    for (const entity of Object.values(json.entities)) {
      const title = entity.sitelinks?.enwiki?.title;
      if (title) counts.set(title, wikipediaEditionCount(Object.keys(entity.sitelinks!)));
    }
  }
  return counts;
}

const args = process.argv.slice(2);
const titles = args.includes('--samples') ? SCALE_SAMPLES.flatMap((sample) => (sample.article ? [sample.article] : [])) : args;
if (titles.length === 0) {
  console.error('英語版 Wikipedia の記事名を並べるか、--samples を付けてください。');
  process.exit(1);
}
const resolved = await resolveTitles(titles);
const counts = await editionCounts([...new Set(resolved.values())]);
for (const title of titles) {
  const target = resolved.get(title)!;
  const count = counts.get(target);
  const label = target === title ? title : `${title}(→ ${target})`;
  console.log(count === undefined ? `${label}\t見つからない(記事名の綴りを確かめてください)` : `${label}\t${count}\t格${siteRankOf(count)}`);
}
