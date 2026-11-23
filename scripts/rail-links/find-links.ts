// OpenStreetMap の線路(Overpass API)から、試しの24駅の直接のつながりを求めて、Markdown の表で書き出す。
//
//   npx vite-node scripts/rail-links/find-links.ts
//
// Overpass API に送るのは、2度四方のタイルの範囲と、線路の条件(railway=rail・usage=main|branch・service なし)だけ。
// 取得したデータは .cache/rail-links/ に置き(コミットしない)、2回目からはそれを使う。

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRailGraph, findDirectLinks, linkKey as key, type Link, type OverpassElement, type Station } from './links';
import { TRIAL_STATIONS } from './trial-stations';

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
/** どこから実行しても、リポジトリの直下の .cache(コミットしない)に置く。 */
const CACHE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.cache', 'rail-links');
const TILE_DEGREES = 2;
/** 主に使う「駅の近く」の半径と、結果が変わらないかを確かめるための半径。 */
const MAIN_RADIUS_KM = 3;
const CHECK_RADII_KM = [2, 5];
const MAX_DETOUR = 1.25;
const NEAR_MISS_KM = 8;
const MAX_VIA_RATIO = 1.1;
/** 判定が微妙とみなす基準。 */
const SUSPECT = { detour: 1.1, viaRatio: 1.25, branchShare: 0.5, km: 150 };

interface Tile {
  south: number;
  west: number;
  north: number;
  east: number;
}

/** 駅すべてを余白つきで囲む範囲を、2度の格子に合わせたタイルに分ける。 */
function tilesAround(stations: Station[], marginDegrees = 0.5): Tile[] {
  const floor = (v: number) => Math.floor(v / TILE_DEGREES) * TILE_DEGREES;
  const south = floor(Math.min(...stations.map((s) => s.lat)) - marginDegrees);
  const north = Math.max(...stations.map((s) => s.lat)) + marginDegrees;
  const west = floor(Math.min(...stations.map((s) => s.lon)) - marginDegrees);
  const east = Math.max(...stations.map((s) => s.lon)) + marginDegrees;
  const tiles: Tile[] = [];
  for (let lat = south; lat < north; lat += TILE_DEGREES) {
    for (let lon = west; lon < east; lon += TILE_DEGREES) {
      tiles.push({ south: lat, west: lon, north: lat + TILE_DEGREES, east: lon + TILE_DEGREES });
    }
  }
  return tiles;
}

function queryFor(tile: Tile): string {
  const bbox = `${tile.south},${tile.west},${tile.north},${tile.east}`;
  return [
    '[out:json][timeout:300];',
    `way["railway"="rail"]["usage"~"^(main|branch)$"][!"service"](${bbox})->.w;`,
    '.w out body qt;',
    'node(w.w);',
    'out skel qt;',
  ].join('\n');
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 混んでいるときは、待つ時間を倍にしながら、サーバーを替えて問い合わせ直す。 */
async function fetchTile(tile: Tile): Promise<{ elements: OverpassElement[]; bytes: number; seconds: number }> {
  // 問い合わせの条件を変えたら取得し直すよう、ファイル名に問い合わせの要約を入れる。
  const query = queryFor(tile);
  const digest = createHash('sha256').update(query).digest('hex').slice(0, 8);
  const file = join(CACHE_DIR, `tile_${tile.south}_${tile.west}_${digest}.json`);
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    return { elements: JSON.parse(text).elements, bytes: statSync(file).size, seconds: 0 };
  }
  let wait = 15_000;
  for (let attempt = 0; attempt < 10; attempt++) {
    const endpoint = ENDPOINTS[attempt % ENDPOINTS.length]!;
    const started = Date.now();
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'rail-links-research/0.1' },
        body: new URLSearchParams({ data: query }),
      });
      const text = await response.text();
      if (response.ok && text.startsWith('{')) {
        const parsed = JSON.parse(text);
        if (parsed.remark) throw new Error(`remark: ${parsed.remark}`);
        writeFileSync(file, text);
        return { elements: parsed.elements, bytes: Buffer.byteLength(text), seconds: (Date.now() - started) / 1000 };
      }
      console.error(`  ${endpoint} ${response.status}、${wait / 1000}秒待つ`);
    } catch (error) {
      console.error(`  ${endpoint} ${String(error)}、${wait / 1000}秒待つ`);
    }
    await sleep(wait);
    wait = Math.min(wait * 2, 240_000);
  }
  throw new Error(`タイル ${JSON.stringify(tile)} を取得できなかった`);
}

function suspectReasons(link: Link, missingAt: number[]): string[] {
  const reasons: string[] = [];
  if (link.detour > SUSPECT.detour) reasons.push(`遠回り ${link.detour.toFixed(2)}`);
  if (link.viaRatio <= SUSPECT.viaRatio) reasons.push(`${link.via}経由でも ${link.viaRatio.toFixed(2)}倍`);
  if (link.nearMiss.length > 0) reasons.push(`${link.nearMiss.join('・')}をかすめる`);
  if (link.branchShare > SUSPECT.branchShare) reasons.push(`支線 ${(link.branchShare * 100).toFixed(0)}%`);
  if (link.km > SUSPECT.km) reasons.push(`${SUSPECT.km}km超`);
  if (missingAt.length > 0) reasons.push(`半径${missingAt.join('・')}kmでは出ない`);
  return reasons;
}

async function main(): Promise<void> {
  mkdirSync(CACHE_DIR, { recursive: true });
  const tiles = tilesAround(TRIAL_STATIONS);
  console.error(`タイル ${tiles.length} 枚`);
  const byKey = new Map<string, OverpassElement>();
  let bytes = 0;
  let seconds = 0;
  for (const [n, tile] of tiles.entries()) {
    const got = await fetchTile(tile);
    bytes += got.bytes;
    seconds += got.seconds;
    for (const el of got.elements) byKey.set(`${el.type}${el.id}`, el);
    console.error(`  ${n + 1}/${tiles.length} ${JSON.stringify(tile)} ${(got.bytes / 1e6).toFixed(1)}MB ${got.seconds.toFixed(0)}秒`);
  }
  const elements = [...byKey.values()];
  const computeStarted = Date.now();
  const graph = buildRailGraph(elements);
  const options = (radiusKm: number) => ({ radiusKm, maxDetour: MAX_DETOUR, nearMissKm: NEAR_MISS_KM, maxViaRatio: MAX_VIA_RATIO });
  const mainLinks = findDirectLinks(graph, TRIAL_STATIONS, options(MAIN_RADIUS_KM));
  const checks = CHECK_RADII_KM.map((r) => ({ r, keys: new Set(findDirectLinks(graph, TRIAL_STATIONS, options(r)).map(key)) }));
  // 経由の比が 1 を超える(経由の駅を通らない道のほうが短い)のに、MAX_VIA_RATIO 以下で外した組。
  const mainKeys = new Set(mainLinks.map(key));
  const nearlyOut = findDirectLinks(graph, TRIAL_STATIONS, { ...options(MAIN_RADIUS_KM), maxViaRatio: 1 }).filter((l) => !mainKeys.has(key(l)));
  const computeSeconds = (Date.now() - computeStarted) / 1000;

  const extra = checks.flatMap(({ r, keys }) => [...keys].filter((k) => !mainLinks.some((l) => key(l) === k)).map((k) => `${k}(半径${r}kmだけ)`));
  const ways = elements.filter((e) => e.type === 'way').length;

  console.log(`取得: タイル${tiles.length}枚、${(bytes / 1e6).toFixed(1)}MB、問い合わせ${seconds.toFixed(0)}秒、線路${ways}本、点${graph.lat.length}個、計算${computeSeconds.toFixed(1)}秒`);
  console.log('');
  console.log('| 駅の組 | 線路の長さ | 遠回り | 主な線路(OSM の name) | 微妙な点 |');
  console.log('|---|---:|---:|---|---|');
  for (const link of [...mainLinks].sort((x, y) => x.km - y.km)) {
    const missingAt = checks.filter(({ keys }) => !keys.has(key(link))).map(({ r }) => r);
    const reasons = suspectReasons(link, missingAt);
    console.log(`| ${key(link)} | ${link.km.toFixed(0)}km | ${link.detour.toFixed(2)} | ${link.lines.slice(0, 3).join(' / ')} | ${reasons.join('、')} |`);
  }
  console.log('');
  console.log(`経由の比が 1〜${MAX_VIA_RATIO} で外した組(微妙な組):`);
  console.log('');
  console.log('| 駅の組 | 線路の長さ | 経由の駅 | 経由の比 | 主な線路(OSM の name) |');
  console.log('|---|---:|---|---:|---|');
  for (const link of [...nearlyOut].sort((x, y) => x.km - y.km)) {
    console.log(`| ${key(link)} | ${link.km.toFixed(0)}km | ${link.via} | ${link.viaRatio.toFixed(2)} | ${link.lines.slice(0, 3).join(' / ')} |`);
  }
  console.log('');
  console.log(`半径${MAIN_RADIUS_KM}kmでは出ず、ほかの半径でだけ出る組: ${extra.length > 0 ? extra.join('、') : 'なし'}`);
  writeFileSync(join(CACHE_DIR, 'links.json'), JSON.stringify(mainLinks, null, 1));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
