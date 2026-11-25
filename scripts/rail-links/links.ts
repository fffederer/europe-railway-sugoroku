// 駅どうしの直接のつながりを、線路の網から求める。
// 「駅の近く」は駅を中心とする半径 radiusKm の円。駅 A の近くから出て、ほかの駅の近くに入らずに
// 駅 B の近くに着ける道があれば、A と B は直接つながる候補になる(Overpass API の取得とは切り離した、純粋な計算)。

export type OverpassElement =
  | { type: 'node'; id: number; lat: number; lon: number }
  | { type: 'way'; id: number; nodes: number[]; tags?: Record<string, string> };

export interface Station {
  name: string;
  lat: number;
  lon: number;
}

/** 線路の網。点は 0 からの番号で持ち、辺には長さ(km)を付ける。 */
export interface RailGraph {
  lat: Float64Array;
  lon: Float64Array;
  /** adjacency[i] は点 i から出る辺の [行き先の番号, 長さkm, 線路の番号] の並び。 */
  adjacency: [number, number, number][][];
  /** 線路(OSM の way)ごとの、名前(name、なければ ref)と、支線かどうか。 */
  ways: { name: string | undefined; branch: boolean }[];
}

export interface Link {
  a: string;
  b: string;
  /** ほかの駅の近くを通らない、近くの円の縁から縁までの最短の線路の長さ(km)。 */
  km: number;
  /** km を、ほかの駅の近くを通ってもよい最短の長さで割った値。1 なら遠回りなし。 */
  detour: number;
  /** 道が、近くの円には入らないが nearMissKm 以内をかすめる駅。 */
  nearMiss: string[];
  /** 道が通る、名前のある線路。道の中での長さの長い順。 */
  lines: string[];
  /** 道のうち、支線(usage=branch)の長さの割合。 */
  branchShare: number;
  /** ほかの駅を1つ経由したときの、いちばん短い道との長さの比(駅の中心から中心で比べる)。大きいほど、経由の駅がない。 */
  viaRatio: number;
  /** viaRatio を与えた、経由の駅。 */
  via: string | undefined;
}

export interface LinkOptions {
  radiusKm: number;
  maxDetour: number;
  /** この距離(km)以内をかすめる駅を、すれすれの駅として挙げる。 */
  nearMissKm: number;
  /** ほかの駅を経由した道が、この倍率以下の長さで済むなら、その駅を経由するつながりとみなして除く。 */
  maxViaRatio: number;
}

const EARTH_RADIUS_KM = 6371;

/** 駅の組を、向きによらず同じ文字列で表す(例: 「ケルン–ボン」)。 */
export function linkKey(link: { a: string; b: string }): string {
  return [link.a, link.b].sort().join('–');
}

export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * たどる線路か。旅客の通る本線(usage=main)と支線(usage=branch)だけを使う。高速新線は usage=main なので含まれる。
 * 側線・車庫・渡り線(service=*)と、貨物専用の線(railway:traffic_mode=freight)は除く。
 */
export function isPassengerLine(tags: Record<string, string> | undefined): boolean {
  if (!tags || tags.railway !== 'rail') return false;
  if (tags.usage !== 'main' && tags.usage !== 'branch') return false;
  if (tags.service !== undefined) return false;
  if (tags['railway:traffic_mode'] === 'freight') return false;
  return true;
}

export function buildRailGraph(elements: Iterable<OverpassElement>): RailGraph {
  const coords = new Map<number, { lat: number; lon: number }>();
  for (const el of elements) if (el.type === 'node') coords.set(el.id, el);

  const index = new Map<number, number>();
  const lat: number[] = [];
  const lon: number[] = [];
  const adjacency: [number, number, number][][] = [];
  const ways: RailGraph['ways'] = [];
  const indexOf = (osmId: number): number | undefined => {
    const known = index.get(osmId);
    if (known !== undefined) return known;
    const c = coords.get(osmId);
    if (!c) return undefined;
    const i = lat.length;
    index.set(osmId, i);
    lat.push(c.lat);
    lon.push(c.lon);
    adjacency.push([]);
    return i;
  };

  for (const el of elements) {
    if (el.type !== 'way' || !isPassengerLine(el.tags)) continue;
    const way = ways.length;
    ways.push({ name: el.tags?.name ?? el.tags?.ref, branch: el.tags?.usage === 'branch' });
    for (let k = 1; k < el.nodes.length; k++) {
      const from = indexOf(el.nodes[k - 1]!);
      const to = indexOf(el.nodes[k]!);
      if (from === undefined || to === undefined || from === to) continue;
      const km = distanceKm(lat[from]!, lon[from]!, lat[to]!, lon[to]!);
      adjacency[from]!.push([to, km, way]);
      adjacency[to]!.push([from, km, way]);
    }
  }
  return { lat: Float64Array.from(lat), lon: Float64Array.from(lon), adjacency, ways };
}

/** 各点が、どの駅の近くにあるか(どの駅の近くでもなければ -1)。近くが重なる点は、近いほうの駅に入れる。 */
function zonesOf(graph: RailGraph, stations: Station[], radiusKm: number): Int32Array {
  const zone = new Int32Array(graph.lat.length).fill(-1);
  for (let i = 0; i < zone.length; i++) {
    let best = radiusKm;
    stations.forEach((s, k) => {
      const d = distanceKm(graph.lat[i]!, graph.lon[i]!, s.lat, s.lon);
      if (d <= best) {
        best = d;
        zone[i] = k;
      }
    });
  }
  return zone;
}

/** 二分ヒープによる最小優先度つき待ち行列。 */
class MinHeap {
  private keys: number[] = [];
  private values: number[] = [];
  get size(): number {
    return this.keys.length;
  }
  push(key: number, value: number): void {
    const keys = this.keys;
    const values = this.values;
    let i = keys.length;
    keys.push(key);
    values.push(value);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent]! <= key) break;
      keys[i] = keys[parent]!;
      values[i] = values[parent]!;
      i = parent;
    }
    keys[i] = key;
    values[i] = value;
  }
  pop(): [number, number] {
    const keys = this.keys;
    const values = this.values;
    const top: [number, number] = [keys[0]!, values[0]!];
    const lastKey = keys.pop()!;
    const lastValue = values.pop()!;
    const n = keys.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= n) break;
        const right = left + 1;
        const child = right < n && keys[right]! < keys[left]! ? right : left;
        if (keys[child]! >= lastKey) break;
        keys[i] = keys[child]!;
        values[i] = values[child]!;
        i = child;
      }
      keys[i] = lastKey;
      values[i] = lastValue;
    }
    return top;
  }
}

interface Search {
  /** 駅ごとの、最初に入った長さ(km)。着けなければ Infinity。 */
  reached: number[];
  /** 駅ごとの、最初に入った点の番号。 */
  arrival: Int32Array;
  /** 最短の道で、各点の1つ手前の点の番号(出発点は -1)。 */
  previous: Int32Array;
  /** 最短の道で、各点に入るときに通った線路の番号。 */
  previousWay: Int32Array;
  /** 各点までの最短の長さ(km)。 */
  dist: Float64Array;
}

/**
 * 駅 from の近くの点すべてから最短の道を広げ、ほかの駅の近くに最初に入った長さを駅ごとに返す。
 * avoidOthers のとき、ほかの駅の近くに入った道はそこで止める(その先へ広げない)。
 */
function searchFrom(graph: RailGraph, zone: Int32Array, from: number, stationCount: number, avoidOthers: boolean): Search {
  const dist = new Float64Array(zone.length).fill(Infinity);
  const previous = new Int32Array(zone.length).fill(-1);
  const previousWay = new Int32Array(zone.length).fill(-1);
  const heap = new MinHeap();
  for (let i = 0; i < zone.length; i++) {
    if (zone[i] === from) {
      dist[i] = 0;
      heap.push(0, i);
    }
  }
  const reached = new Array<number>(stationCount).fill(Infinity);
  const arrival = new Int32Array(stationCount).fill(-1);
  while (heap.size > 0) {
    const [d, i] = heap.pop();
    if (d > dist[i]!) continue;
    const z = zone[i]!;
    if (z !== -1 && z !== from) {
      if (d < reached[z]!) {
        reached[z] = d;
        arrival[z] = i;
      }
      if (avoidOthers) continue;
    }
    for (const [j, km, way] of graph.adjacency[i]!) {
      const nd = d + km;
      if (nd < dist[j]!) {
        dist[j] = nd;
        previous[j] = i;
        previousWay[j] = way;
        heap.push(nd, j);
      }
    }
  }
  return { reached, arrival, previous, previousWay, dist };
}

/** 着いた点から出発点までさかのぼった、道の点の番号の並び。 */
function pathTo(search: Search, station: number): number[] {
  const path: number[] = [];
  for (let i = search.arrival[station]!; i !== -1; i = search.previous[i]!) path.push(i);
  return path.reverse();
}

/** 道の各辺の長さを線路ごとに足し、名前のある線路の並びと支線の割合を出す。 */
function linesAlong(graph: RailGraph, search: Search, path: number[]): { lines: string[]; branchShare: number } {
  const byName = new Map<string, number>();
  let total = 0;
  let branch = 0;
  for (const i of path.slice(1)) {
    const km = search.dist[i]! - search.dist[search.previous[i]!]!;
    const way = graph.ways[search.previousWay[i]!]!;
    total += km;
    if (way.branch) branch += km;
    if (way.name !== undefined) byName.set(way.name, (byName.get(way.name) ?? 0) + km);
  }
  const lines = [...byName].sort((x, y) => y[1] - x[1]).map(([name]) => name);
  return { lines, branchShare: total > 0 ? branch / total : 0 };
}

export function findDirectLinks(graph: RailGraph, stations: Station[], options: LinkOptions): Link[] {
  const zone = zonesOf(graph, stations, options.radiusKm);
  // 駅の中心から中心までのおおよその線路の長さ(円の縁から縁までの長さに、円の半径2つ分を足す)。
  const centerKm = (km: number) => km + 2 * options.radiusKm;
  const free: number[][] = [];
  const candidates: Omit<Link, 'viaRatio' | 'via'>[] = [];
  const indices: [number, number][] = [];
  stations.forEach((_, a) => {
    const avoid = searchFrom(graph, zone, a, stations.length, true);
    const freeSearch = searchFrom(graph, zone, a, stations.length, false);
    free.push(freeSearch.reached);
    for (let b = a + 1; b < stations.length; b++) {
      const km = avoid.reached[b]!;
      if (km === Infinity) continue;
      const detour = km / Math.max(freeSearch.reached[b]!, 1e-9);
      if (detour > options.maxDetour) continue;
      const path = pathTo(avoid, b);
      const nearMiss = stations
        .filter((s, k) => k !== a && k !== b && path.some((i) => distanceKm(graph.lat[i]!, graph.lon[i]!, s.lat, s.lon) <= options.nearMissKm))
        .map((s) => s.name);
      candidates.push({ a: stations[a]!.name, b: stations[b]!.name, km, detour, nearMiss, ...linesAlong(graph, avoid, path) });
      indices.push([a, b]);
    }
  });

  const links: Link[] = [];
  candidates.forEach((candidate, n) => {
    const [a, b] = indices[n]!;
    let viaRatio = Infinity;
    let via: string | undefined;
    stations.forEach((s, c) => {
      if (c === a || c === b) return;
      const ratio = (centerKm(free[a]![c]!) + centerKm(free[c]![b]!)) / centerKm(candidate.km);
      if (ratio < viaRatio) {
        viaRatio = ratio;
        via = s.name;
      }
    });
    if (viaRatio > options.maxViaRatio) links.push({ ...candidate, viaRatio, via });
  });
  return links;
}
