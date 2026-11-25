// OpenStreetMap の線路(Overpass API)から、駅どうしの直接のつながりを求めて、Markdown の表で書き出す。
//
//   npx vite-node scripts/rail-links/find-links.ts                 01 の試しの24駅
//   npx vite-node scripts/rail-links/find-links.ts <地域のフォルダ>  地域の stations.json の駅
//
// 地域のフォルダを渡すと、駅の近く(±1度)にかかるタイルだけを取得し、結果を同じフォルダの
// links.json(生成スクリプトの入力。a・b は駅の id)と links-report.md(微妙な組の印つきの表)に書き出す。
// 線路の網が大きくなるので、メモリが足りなければ NODE_OPTIONS=--max-old-space-size=8192 を付けて動かす。
//
// Overpass API に送るのは、2度四方のタイルの範囲と、線路の条件(railway=rail・usage=main|branch・service なし)だけ。
// 取得したデータは .cache/rail-links/ に置き(コミットしない)、2回目からはそれを使う。

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRailGraph, findDirectLinks, isPassengerLine, linkKey as key, type Link, type OverpassElement, type Station } from './links';
import { tilesAround, tilesNear, type Tile } from './tiles';
import { TRIAL_STATIONS } from './trial-stations';

const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
/** どこから実行しても、リポジトリの直下の .cache(コミットしない)に置く。 */
const CACHE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.cache', 'rail-links');
/** 主に使う「駅の近く」の半径と、結果が変わらないかを確かめるための半径。 */
const MAIN_RADIUS_KM = 3;
const CHECK_RADII_KM = [2, 5];
/** 地域の駅の近くとして取得する範囲(緯度経度の余白)。駅の間の線路が途切れないよう、試しの地域の0.5度より広くとる。 */
const REGION_MARGIN_DEGREES = 1;
const MAX_DETOUR = 1.25;
const NEAR_MISS_KM = 8;
const MAX_VIA_RATIO = 1.1;
/** 判定が微妙とみなす基準。 */
const SUSPECT = { detour: 1.1, viaRatio: 1.25, branchShare: 0.5, km: 150 };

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

type Fetched = { elements: OverpassElement[]; bytes: number; seconds: number };

/** タイルを保存するファイル。問い合わせの条件を変えたら取得し直すよう、ファイル名に問い合わせの要約を入れる。 */
function cacheFileOf(tile: Tile): string {
  const digest = createHash('sha256').update(queryFor(tile)).digest('hex').slice(0, 8);
  return join(CACHE_DIR, `tile_${tile.south}_${tile.west}_${digest}.json`);
}

/** 混んでいるときは、待つ時間を倍にしながら、サーバーを替えて、attempts 回まで問い合わせ直す。 */
async function fetchTile(tile: Tile, attempts = 10): Promise<Fetched> {
  const query = queryFor(tile);
  const file = cacheFileOf(tile);
  if (existsSync(file)) {
    const text = readFileSync(file, 'utf8');
    return { elements: JSON.parse(text).elements, bytes: statSync(file).size, seconds: 0 };
  }
  let wait = 15_000;
  for (let attempt = 0; attempt < attempts; attempt++) {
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

/** 分けたタイルの最小の大きさ(度)。 */
const MIN_TILE_DEGREES = 0.5;
/** 分けられるタイルで、分ける前に問い合わせる回数。 */
const ATTEMPTS_BEFORE_SPLIT = 4;

/**
 * タイルを取得する。線路の多いタイルが、混んでいるサーバーで時間切れになり続けるときは、
 * 4つに分けて取り直す(分けたタイルも、同じように取得し、保存する)。
 */
async function fetchArea(tile: Tile): Promise<Fetched> {
  const half = (tile.north - tile.south) / 2;
  if (half < MIN_TILE_DEGREES) return fetchTile(tile);
  const quarters = [tile.south, tile.south + half].flatMap((south) =>
    [tile.west, tile.west + half].map((west) => ({ south, west, north: south + half, east: west + half })),
  );
  // 前に分けて取得したタイルは、分けたまま読む。
  const splitBefore = !existsSync(cacheFileOf(tile)) && existsSync(cacheFileOf(quarters[0]!));
  if (!splitBefore) {
    try {
      return await fetchTile(tile, ATTEMPTS_BEFORE_SPLIT);
    } catch {
      console.error(`  ${JSON.stringify(tile)} を4つに分けて取り直す`);
    }
  }
  const total: Fetched = { elements: [], bytes: 0, seconds: 0 };
  for (const quarter of quarters) {
    const got = await fetchArea(quarter);
    for (const el of got.elements) total.elements.push(el);
    total.bytes += got.bytes;
    total.seconds += got.seconds;
  }
  return total;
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

/** 取得したタイルの線路のうち、たどる線路とその点だけを、重複なく小さな形で持つ(地域全体を一度に読むため)。 */
class RailData {
  private nodeLat = new Map<number, number>();
  private nodeLon = new Map<number, number>();
  private ways = new Map<number, OverpassElement>();
  add(elements: OverpassElement[]): void {
    for (const el of elements) {
      if (el.type === 'node') {
        this.nodeLat.set(el.id, el.lat);
        this.nodeLon.set(el.id, el.lon);
      } else if (isPassengerLine(el.tags)) {
        const { railway, usage, name, ref } = el.tags!;
        const tags: Record<string, string> = { railway: railway!, usage: usage! };
        if (name !== undefined) tags.name = name;
        if (ref !== undefined) tags.ref = ref;
        this.ways.set(el.id, { type: 'way', id: el.id, nodes: el.nodes, tags });
      }
    }
  }
  get wayCount(): number {
    return this.ways.size;
  }
  /** buildRailGraph に渡す要素の並び(何度でもたどれる)。 */
  elements(): Iterable<OverpassElement> {
    const { nodeLat, nodeLon, ways } = this;
    return {
      *[Symbol.iterator]() {
        for (const [id, lat] of nodeLat) yield { type: 'node' as const, id, lat, lon: nodeLon.get(id)! };
        yield* ways.values();
      },
    };
  }
}

type RegionStation = { id: string; nameKana: string; lat: number; lon: number };

async function main(): Promise<void> {
  mkdirSync(CACHE_DIR, { recursive: true });
  const regionDir = process.argv[2];
  const regionStations = regionDir ? (JSON.parse(readFileSync(join(regionDir, 'stations.json'), 'utf8')) as RegionStation[]) : undefined;
  // 地域では、駅の id を名前にして求め、表では日本語名に直す。
  const stations: Station[] = regionStations ? regionStations.map(({ id, lat, lon }) => ({ name: id, lat, lon })) : TRIAL_STATIONS;
  const kanaOf = new Map(regionStations?.map((s) => [s.id, s.nameKana]));
  const label = (name: string | undefined) => (name === undefined ? '' : (kanaOf.get(name) ?? name));
  const pairLabel = (link: { a: string; b: string }) => [label(link.a), label(link.b)].sort().join('–');
  const tiles = regionStations ? tilesNear(stations, REGION_MARGIN_DEGREES) : tilesAround(TRIAL_STATIONS);
  console.error(`駅 ${stations.length}、タイル ${tiles.length} 枚`);
  const rail = new RailData();
  let bytes = 0;
  let seconds = 0;
  for (const [n, tile] of tiles.entries()) {
    const got = await fetchArea(tile);
    bytes += got.bytes;
    seconds += got.seconds;
    rail.add(got.elements);
    console.error(`  ${n + 1}/${tiles.length} ${JSON.stringify(tile)} ${(got.bytes / 1e6).toFixed(1)}MB ${got.seconds.toFixed(0)}秒`);
  }
  const computeStarted = Date.now();
  const graph = buildRailGraph(rail.elements());
  console.error(`線路の網: 点${graph.lat.length}個。つながりを計算する`);
  const options = (radiusKm: number) => ({ radiusKm, maxDetour: MAX_DETOUR, nearMissKm: NEAR_MISS_KM, maxViaRatio: MAX_VIA_RATIO });
  const mainLinks = findDirectLinks(graph, stations, options(MAIN_RADIUS_KM));
  const checks = CHECK_RADII_KM.map((r) => ({ r, keys: new Set(findDirectLinks(graph, stations, options(r)).map(key)) }));
  // 経由の比が 1 を超える(経由の駅を通らない道のほうが短い)のに、MAX_VIA_RATIO 以下で外した組。
  const mainKeys = new Set(mainLinks.map(key));
  const nearlyOut = findDirectLinks(graph, stations, { ...options(MAIN_RADIUS_KM), maxViaRatio: 1 }).filter((l) => !mainKeys.has(key(l)));
  const computeSeconds = (Date.now() - computeStarted) / 1000;

  const labelKey = (k: string) => k.split('–').map(label).sort().join('–');
  const extra = checks.flatMap(({ r, keys }) => [...keys].filter((k) => !mainKeys.has(k)).map((k) => `${labelKey(k)}(半径${r}kmだけ)`));
  const reasonsOf = (link: Link) =>
    suspectReasons(
      { ...link, via: label(link.via), nearMiss: link.nearMiss.map(label) },
      checks.filter(({ keys }) => !keys.has(key(link))).map(({ r }) => r),
    );
  const linked = new Set(mainLinks.flatMap((l) => [l.a, l.b]));
  const isolated = stations.filter((s) => !linked.has(s.name)).map((s) => label(s.name));

  const lines: string[] = [];
  lines.push(`取得: タイル${tiles.length}枚、${(bytes / 1e6).toFixed(1)}MB、問い合わせ${seconds.toFixed(0)}秒、線路${rail.wayCount}本、点${graph.lat.length}個、計算${computeSeconds.toFixed(1)}秒`);
  lines.push('');
  lines.push(`直接つながる駅の組(${mainLinks.length}組):`);
  lines.push('');
  lines.push('| 駅の組 | 線路の長さ | 遠回り | 主な線路(OSM の name) | 微妙な点 |');
  lines.push('|---|---:|---:|---|---|');
  for (const link of [...mainLinks].sort((x, y) => x.km - y.km)) {
    lines.push(`| ${pairLabel(link)} | ${link.km.toFixed(0)}km | ${link.detour.toFixed(2)} | ${link.lines.slice(0, 3).join(' / ')} | ${reasonsOf(link).join('、')} |`);
  }
  lines.push('');
  lines.push(`経由の比が 1〜${MAX_VIA_RATIO} で外した組(微妙な組):`);
  lines.push('');
  lines.push('| 駅の組 | 線路の長さ | 経由の駅 | 経由の比 | 主な線路(OSM の name) |');
  lines.push('|---|---:|---|---:|---|');
  for (const link of [...nearlyOut].sort((x, y) => x.km - y.km)) {
    lines.push(`| ${pairLabel(link)} | ${link.km.toFixed(0)}km | ${label(link.via)} | ${link.viaRatio.toFixed(2)} | ${link.lines.slice(0, 3).join(' / ')} |`);
  }
  lines.push('');
  lines.push(`半径${MAIN_RADIUS_KM}kmでは出ず、ほかの半径でだけ出る組: ${extra.length > 0 ? extra.join('、') : 'なし'}`);
  lines.push('');
  lines.push(`どの駅ともつながらなかった駅: ${isolated.length > 0 ? isolated.join('、') : 'なし'}`);
  const report = lines.join('\n');
  console.log(report);

  if (regionDir) {
    const links = [...mainLinks]
      .sort((x, y) => x.km - y.km)
      .map((l) => ({ a: l.a, b: l.b, km: Math.round(l.km), lines: l.lines.slice(0, 3), suspect: reasonsOf(l) }));
    writeFileSync(join(regionDir, 'links.json'), `${JSON.stringify(links, null, 1)}\n`);
    writeFileSync(join(regionDir, 'links-report.md'), `# 駅のつながり(OpenStreetMap から自動で求めた結果)\n\n${report}\n`);
  } else {
    writeFileSync(join(CACHE_DIR, 'links.json'), JSON.stringify(mainLinks, null, 1));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
