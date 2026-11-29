import type { GridPoint } from '../../src/board/grid';

/**
 * 接続1本の長さ(格子)の上限。路線の接続は1格子〜数格子で、地形に合わせて長くしてよい(設計ルール9章)。
 * 経路が海を通るのは、続けてこれより1つ少ない格子までで、海の上にはマスを置かない。
 */
export const MAX_GAP = 3;

/** 経路を探す範囲の、2駅を囲む四角からの余白(格子)。 */
const SEARCH_MARGIN = 4;

/** 経路の費用: 1格子進む・曲がる・海の格子点を通る。同じ長さなら曲がる所の少ない経路、海を通らない経路を選ぶ。 */
const STEP_COST = 10;
const BEND_COST = 3;
const SEA_COST = 20;
/** 揺らぎ(0以上1未満)1あたりの費用。同じ長さの経路の選び方を変えるだけで、遠回りはさせない程度にする。 */
const JITTER_COST = 2;

/** 2つの格子点の縦横の距離(格子)。 */
export const gridDistance = (p: GridPoint, q: GridPoint): number => Math.abs(p.col - q.col) + Math.abs(p.row - q.row);

/** 遠回りの上限: 経路の長さは、2駅の縦横の距離に、その半分(切り上げ。2格子より少なければ2格子)を足したものまで。 */
export function maxRouteSteps(distance: number): number {
  return distance + Math.max(2, Math.ceil(distance / 2));
}

const DIRECTIONS: readonly GridPoint[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];
/** 向きがまだない(出発した駅にいる)状態。 */
const NO_DIRECTION = DIRECTIONS.length;

/**
 * 2駅をつなぐ経路を、縦横に1格子ずつ進む格子点の並び(両端の駅を含む)で求める。
 * 途中の格子点は、ほかのマスや経路がない所(isFree)だけを通り、曲がる所(マスを置く)は陸にする。
 * 海は、続けて MAX_GAP − 1 格子までなら通ってよい(湾や河口を渡る線)。遠回りは maxRouteSteps まで。
 * jitter(格子点ごとの0以上1未満の値)を渡すと、同じ長さの経路のうちどれを選ぶかが変わる。つなげなければ undefined。
 */
export function findRoute(
  from: GridPoint,
  to: GridPoint,
  isFree: (point: GridPoint) => boolean,
  isLand: (point: GridPoint) => boolean,
  jitter?: (point: GridPoint) => number,
): GridPoint[] | undefined {
  const maxSteps = maxRouteSteps(gridDistance(from, to));
  const west = Math.min(from.col, to.col) - SEARCH_MARGIN;
  const east = Math.max(from.col, to.col) + SEARCH_MARGIN;
  const north = Math.min(from.row, to.row) - SEARCH_MARGIN;
  const south = Math.max(from.row, to.row) + SEARCH_MARGIN;
  const width = east - west + 1;
  const height = south - north + 1;
  const seaStates = MAX_GAP;
  // 状態: 格子点 × 向き × 続けて通った海の格子点の数。
  const stateOf = (col: number, row: number, dir: number, sea: number) =>
    (((row - north) * width + (col - west)) * (NO_DIRECTION + 1) + dir) * seaStates + sea;
  const total = width * height * (NO_DIRECTION + 1) * seaStates;
  const cost = new Float64Array(total).fill(Infinity);
  const steps = new Int32Array(total);
  const previous = new Int32Array(total).fill(-1);
  const landCache = new Map<number, boolean>();
  const land = (col: number, row: number) => {
    const key = (row - north) * width + (col - west);
    let known = landCache.get(key);
    if (known === undefined) {
      known = isLand({ col, row });
      landCache.set(key, known);
    }
    return known;
  };

  const heap = new MinHeap();
  const start = stateOf(from.col, from.row, NO_DIRECTION, 0);
  cost[start] = 0;
  heap.push(0, start);
  let goal = -1;
  while (heap.size > 0) {
    const [c, state] = heap.pop();
    if (c > cost[state]!) continue;
    const sea = state % seaStates;
    const dir = Math.floor(state / seaStates) % (NO_DIRECTION + 1);
    const cell = Math.floor(state / seaStates / (NO_DIRECTION + 1));
    const col = (cell % width) + west;
    const row = Math.floor(cell / width) + north;
    if (col === to.col && row === to.row) {
      goal = state;
      break;
    }
    for (let d = 0; d < DIRECTIONS.length; d++) {
      const turning = dir !== NO_DIRECTION && dir !== d;
      // 来た向きへは戻らない。曲がる所にはマスを置くので、海では曲がらない(出発した駅では向きを自由に選べる)。
      if (dir !== NO_DIRECTION && DIRECTIONS[dir]!.col === -DIRECTIONS[d]!.col && DIRECTIONS[dir]!.row === -DIRECTIONS[d]!.row) {
        continue;
      }
      if (turning && sea > 0) continue;
      const next = { col: col + DIRECTIONS[d]!.col, row: row + DIRECTIONS[d]!.row };
      if (next.col < west || next.col > east || next.row < north || next.row > south) continue;
      const arrived = next.col === to.col && next.row === to.row;
      let nextSea = 0;
      if (!arrived) {
        if (!isFree(next)) continue;
        if (!land(next.col, next.row)) {
          nextSea = sea + 1;
          if (nextSea >= seaStates) continue;
        }
      }
      const nextSteps = steps[state]! + 1;
      if (nextSteps + Math.abs(next.col - to.col) + Math.abs(next.row - to.row) > maxSteps) continue;
      const nextState = stateOf(next.col, next.row, d, nextSea);
      const nextCost =
        c +
        STEP_COST +
        (turning ? BEND_COST : 0) +
        (nextSea > 0 ? SEA_COST : 0) +
        (jitter && !arrived ? jitter(next) * JITTER_COST : 0);
      if (nextCost < cost[nextState]!) {
        cost[nextState] = nextCost;
        steps[nextState] = nextSteps;
        previous[nextState] = state;
        heap.push(nextCost, nextState);
      }
    }
  }
  if (goal < 0) return undefined;
  const path: GridPoint[] = [];
  for (let state = goal; state >= 0; state = previous[state]!) {
    const cell = Math.floor(state / seaStates / (NO_DIRECTION + 1));
    path.push({ col: (cell % width) + west, row: Math.floor(cell / width) + north });
  }
  return path.reverse();
}

/** 経路の途中で、曲がる所の番号。 */
function bendIndexes(path: GridPoint[]): Set<number> {
  const bends = new Set<number>();
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1]!;
    const b = path[i + 1]!;
    if (a.col !== b.col && a.row !== b.row) bends.add(i);
  }
  return bends;
}

/** 経路の途中で、マスを置ける(陸の)格子点の番号。 */
function landIndexes(path: GridPoint[], isLand: (point: GridPoint) => boolean): number[] {
  const indexes: number[] = [];
  for (let i = 1; i < path.length - 1; i++) if (isLand(path[i]!)) indexes.push(i);
  return indexes;
}

/**
 * 接続1本が MAX_GAP 格子以内になり、曲がる所と required(分岐のマスを置く所)をすべて含む、最も少ないマスの置き方(経路の番号)。
 * 前から順に、次の曲がる所を越えない範囲で、いちばん遠い陸の格子点を選ぶ。置けなければ undefined。
 */
function fewestSquares(path: GridPoint[], isLand: (point: GridPoint) => boolean, required: number[] = []): number[] | undefined {
  const bends = new Set([...bendIndexes(path), ...required]);
  const lands = landIndexes(path, isLand);
  const end = path.length - 1;
  const chosen: number[] = [];
  let current = 0;
  while (end - current > MAX_GAP || [...bends].some((b) => b > current)) {
    const nextBend = Math.min(...[...bends].filter((b) => b > current), end);
    const reach = Math.min(current + MAX_GAP, nextBend);
    if (reach === nextBend && nextBend !== end) {
      chosen.push(nextBend);
      current = nextBend;
      continue;
    }
    const candidates = lands.filter((i) => i > current && i <= reach);
    if (candidates.length === 0) return undefined;
    current = candidates[candidates.length - 1]!;
    chosen.push(current);
  }
  return chosen;
}

/**
 * 経路に置けるマスの数の範囲。最少は接続1本を MAX_GAP 格子以内にし曲がる所と required(経路の番号)に置く数、
 * 最多は途中の陸の格子点の数。
 */
export function squareRange(
  path: GridPoint[],
  isLand: (point: GridPoint) => boolean,
  required: number[] = [],
): { min: number; max: number } {
  const fewest = fewestSquares(path, isLand, required);
  if (!fewest) throw new Error('経路の上に、接続の長さの上限を守ってマスを置けません');
  return { min: fewest.length, max: landIndexes(path, isLand).length };
}

/**
 * 経路の上に count 個のマスを置く格子点(駅から順に)。曲がる所と required(経路の番号)には必ず置き、残りは、
 * いちばん長い接続の真ん中に近い陸の格子点に1つずつ足して、接続の長さをなるべくそろえる。
 */
export function chooseSquares(
  path: GridPoint[],
  isLand: (point: GridPoint) => boolean,
  count: number,
  required: number[] = [],
): GridPoint[] {
  const { min, max } = squareRange(path, isLand, required);
  if (count < min || count > max) throw new Error(`経路に置けるマスは ${min}〜${max} 個です(${count} 個は置けません)`);
  const chosen = new Set(fewestSquares(path, isLand, required)!);
  const lands = landIndexes(path, isLand);
  while (chosen.size < count) {
    const stops = [0, ...[...chosen].sort((a, b) => a - b), path.length - 1];
    let best: { index: number; gap: number; offset: number } | undefined;
    for (let k = 1; k < stops.length; k++) {
      const lo = stops[k - 1]!;
      const hi = stops[k]!;
      const middle = (lo + hi) / 2;
      for (const i of lands) {
        if (i <= lo || i >= hi) continue;
        const offset = Math.abs(i - middle);
        if (!best || hi - lo > best.gap || (hi - lo === best.gap && offset < best.offset)) {
          best = { index: i, gap: hi - lo, offset };
        }
      }
    }
    chosen.add(best!.index);
  }
  return [...chosen].sort((a, b) => a - b).map((i) => path[i]!);
}

/**
 * 航路の接続1本の長さ(格子)の上限。航路は特別な道なので、路線(MAX_GAP)より長くとってよい(設計ルール3章)。
 */
export const SEA_MAX_GAP = 5;

/** 航路を探す範囲の、2駅を囲む四角からの余白(格子)。 */
const SEA_SEARCH_MARGIN = 8;
/** 航路の費用: 1格子進む・曲がる・陸の格子点を通る(狭い海峡や半島をかすめる所だけ、陸を通ってよい)。 */
const SEA_STEP_COST = 10;
const SEA_BEND_COST = 6;
const SEA_LAND_COST = 60;

/**
 * 港の駅どうしをつなぐ航路の経路を、縦横に1格子ずつ進む格子点の並び(両端の駅を含む)で求める。
 * 途中の格子点は、ほかのマスや経路がない所(isFree)だけを通る。海を通る経路を選び、陸は、海だけでは通れない所
 * (狭い海峡など)でだけ通る。曲がる所の少ない経路を選ぶ。つなげなければ undefined。
 */
export function findSeaRoute(
  from: GridPoint,
  to: GridPoint,
  isFree: (point: GridPoint) => boolean,
  isLand: (point: GridPoint) => boolean,
): GridPoint[] | undefined {
  const west = Math.min(from.col, to.col) - SEA_SEARCH_MARGIN;
  const east = Math.max(from.col, to.col) + SEA_SEARCH_MARGIN;
  const north = Math.min(from.row, to.row) - SEA_SEARCH_MARGIN;
  const south = Math.max(from.row, to.row) + SEA_SEARCH_MARGIN;
  const width = east - west + 1;
  const height = south - north + 1;
  const stateOf = (col: number, row: number, dir: number) => ((row - north) * width + (col - west)) * (NO_DIRECTION + 1) + dir;
  const total = width * height * (NO_DIRECTION + 1);
  const cost = new Float64Array(total).fill(Infinity);
  const previous = new Int32Array(total).fill(-1);
  const heap = new MinHeap();
  const start = stateOf(from.col, from.row, NO_DIRECTION);
  cost[start] = 0;
  heap.push(0, start);
  let goal = -1;
  while (heap.size > 0) {
    const [c, state] = heap.pop();
    if (c > cost[state]!) continue;
    const dir = state % (NO_DIRECTION + 1);
    const cell = Math.floor(state / (NO_DIRECTION + 1));
    const col = (cell % width) + west;
    const row = Math.floor(cell / width) + north;
    if (col === to.col && row === to.row) {
      goal = state;
      break;
    }
    for (let d = 0; d < DIRECTIONS.length; d++) {
      if (dir !== NO_DIRECTION && DIRECTIONS[dir]!.col === -DIRECTIONS[d]!.col && DIRECTIONS[dir]!.row === -DIRECTIONS[d]!.row) {
        continue;
      }
      const next = { col: col + DIRECTIONS[d]!.col, row: row + DIRECTIONS[d]!.row };
      if (next.col < west || next.col > east || next.row < north || next.row > south) continue;
      const arrived = next.col === to.col && next.row === to.row;
      if (!arrived && !isFree(next)) continue;
      const nextCost =
        c +
        SEA_STEP_COST +
        (dir !== NO_DIRECTION && dir !== d ? SEA_BEND_COST : 0) +
        (!arrived && isLand(next) ? SEA_LAND_COST : 0);
      const nextState = stateOf(next.col, next.row, d);
      if (nextCost < cost[nextState]!) {
        cost[nextState] = nextCost;
        previous[nextState] = state;
        heap.push(nextCost, nextState);
      }
    }
  }
  if (goal < 0) return undefined;
  const path: GridPoint[] = [];
  for (let state = goal; state >= 0; state = previous[state]!) {
    const cell = Math.floor(state / (NO_DIRECTION + 1));
    path.push({ col: (cell % width) + west, row: Math.floor(cell / width) + north });
  }
  return path.reverse();
}

/**
 * 航路の経路の上に置くマスの格子点(駅から順に)。曲がる所には必ず置き、曲がる所と両端の間は、
 * 接続1本が SEA_MAX_GAP 格子以内になる最も少ない数のマスを、なるべく等しい間隔で置く。
 * 等しい間隔の位置が陸なら、隣の海の格子点にずらす(接続の長さの上限を守れるときだけ)。
 */
export function chooseSeaSquares(path: GridPoint[], isLand: (point: GridPoint) => boolean): GridPoint[] {
  const stops = [0, ...[...bendIndexes(path)].sort((a, b) => a - b), path.length - 1];
  const chosen: number[] = [];
  for (let k = 1; k < stops.length; k++) {
    const lo = stops[k - 1]!;
    const hi = stops[k]!;
    const parts = Math.ceil((hi - lo) / SEA_MAX_GAP);
    let last = lo;
    for (let j = 1; j < parts; j++) {
      const ideal = lo + Math.round(((hi - lo) * j) / parts);
      const nextIdeal = j + 1 < parts ? lo + Math.round(((hi - lo) * (j + 1)) / parts) : hi;
      let index = ideal;
      if (isLand(path[ideal]!)) {
        const shifted = [ideal - 1, ideal + 1].find(
          (i) => i > last && i < hi && !isLand(path[i]!) && i - last <= SEA_MAX_GAP && nextIdeal - i <= SEA_MAX_GAP,
        );
        if (shifted !== undefined) index = shifted;
      }
      chosen.push(index);
      last = index;
    }
    if (hi !== path.length - 1) chosen.push(hi);
  }
  return chosen.map((i) => path[i]!);
}

/** 費用の小さい順に取り出す、二分ヒープ。 */
class MinHeap {
  private keys: number[] = [];
  private values: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  push(key: number, value: number): void {
    this.keys.push(key);
    this.values.push(value);
    let i = this.keys.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.keys[parent]! <= this.keys[i]!) break;
      this.swap(i, parent);
      i = parent;
    }
  }

  pop(): [number, number] {
    const top: [number, number] = [this.keys[0]!, this.values[0]!];
    const lastKey = this.keys.pop()!;
    const lastValue = this.values.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = lastKey;
      this.values[0] = lastValue;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < this.keys.length && this.keys[l]! < this.keys[smallest]!) smallest = l;
        if (r < this.keys.length && this.keys[r]! < this.keys[smallest]!) smallest = r;
        if (smallest === i) break;
        this.swap(i, smallest);
        i = smallest;
      }
    }
    return top;
  }

  private swap(i: number, j: number): void {
    [this.keys[i], this.keys[j]] = [this.keys[j]!, this.keys[i]!];
    [this.values[i], this.values[j]] = [this.values[j]!, this.values[i]!];
  }
}
