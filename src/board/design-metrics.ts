import type { Board } from './types';

/**
 * 設計ルール(docs/EUmap_design_rule.md)の数値を、盤面から計算する。
 * 定義は、設計ルールの元になった桃鉄2の分析(../momotetsu-map-analysis の scripts/stats_v2.py・extra_metrics.py・analyze.py)と同じにする。
 * 盤面はマスを頂点、接続を辺とするグラフとして扱い、同じ2マスをつなぐ接続は1本に数える。
 */

/** マスの種類。other は桃鉄の「その他マス」で、ヨーロッパの盤面にはない。 */
export type MetricSquareKind = 'station' | 'plus' | 'minus' | 'card' | 'other';

/** 計算に使う盤面の形。special は航路などの「特別な道」の接続。 */
export type MetricGraph = {
  squares: { id: string; kind: MetricSquareKind }[];
  links: { a: string; b: string; special?: boolean }[];
};

/** 色マスの色: プラスマス(青)・マイナスマス(赤)・カードマス(黄)。 */
export type ColorKey = 'plus' | 'minus' | 'card';
export const COLOR_KEYS: readonly ColorKey[] = ['plus', 'minus', 'card'];

/** 区間・駅間ルートの、色マスの数による分け方。 */
export const COLOR_COUNT_BINS = ['2', '3', '4', '5-6', '7+'] as const;
export type ColorCountBin = (typeof COLOR_COUNT_BINS)[number];

/** 色マスの数がその分け方に入る並びの数(n)と、その中で1色・2色・3色の並びの割合。 */
export type ColorCountShare = { n: number; one: number; two: number; three: number };

export const BRANCH_GAP_BINS = ['1', '2', '3', '4-5', '6-9', '10+'] as const;
export const LOOP_SIZE_BINS = ['04', '05-08', '09-12', '13-20', '21-40', '41+'] as const;

/** サイコロの数(1〜5個)。 */
export const DICE_COUNTS = [1, 2, 3, 4, 5] as const;
export type DiceCount = (typeof DICE_COUNTS)[number];

export type DesignMetrics = {
  squares: number;
  stations: number;
  links: number;
  // 1章 マス種別の割合
  /** 全マスのうち駅マスの割合。 */
  stationShare: number;
  /** 色マスのうち、それぞれの色の割合。 */
  colorShare: Record<ColorKey, number>;
  // 3章 区間の長さ
  /** 区間(駅・分岐点・行き止まりの間)の長さ(両端を除くマスの数)ごとの区間の数。 */
  segmentLengths: Record<number, number>;
  /** 6マス以上の区間のうち、特別な道(航路)でないものの数。 */
  longSegments: number;
  // 4章 色の並び方
  /** 色の遷移確率: transition[a][b] は、a の色マスの隣の色マスが b である確率。 */
  transition: Record<ColorKey, Record<ColorKey, number>>;
  /** 同色隣接率: 隣り合う色マスの組のうち、同じ色の組の割合。 */
  sameAdjacent: number;
  /** 駅の隣の色マスの色の割合。 */
  nextToStation: Record<ColorKey, number>;
  /** 区間(駅・分岐点・行き止まりで区切った色マスの連なり)の中の色の数。 */
  segmentColors: Record<ColorCountBin, ColorCountShare>;
  /** 駅間ルート(駅から色マスだけを通って別の駅へ着く道。色マス12個まで)の中の色の数。 */
  routeColors: Record<ColorCountBin, ColorCountShare>;
  // 5章 路線網の形
  edgesPerSquare: number;
  /** ループの数(接続の数 − マスの数 + つながった塊の数)。 */
  loops: number;
  loopsPer100: number;
  /** 接続の本数ごとのマスの割合(4 は4本以上)。 */
  degreeShare: Record<1 | 2 | 3 | 4, number>;
  /** 分岐点(接続3本以上)の数(100マスあたり)。 */
  branchPer100: number;
  /** 分岐点から、一本道で直接つながる次の分岐点までの歩数の分布。 */
  branchGap: Record<(typeof BRANCH_GAP_BINS)[number], number>;
  /** 最小のループの組の、ループの大きさ(マスの数)の分布。 */
  loopSize: Record<(typeof LOOP_SIZE_BINS)[number], number>;
  loopSizeMedian: number;
  /** ループに含まれるマスの割合。 */
  onLoopShare: number;
  /** 関節点(そのマスを通らないと先へ行けないマス)の割合。 */
  articulationShare: number;
  /** 1本切ると盤面が分かれる接続の割合。 */
  bridgeShare: number;
  /** 駅から出発して、サイコロの数ごとに、1回の移動で分岐を選ぶ回数の平均と、一度も選べない確率。 */
  choices: Record<DiceCount, { meanChoices: number; noChoice: number }>;
  /** 駅から、出目1〜6それぞれで止まれるマスの数の合計(一本道なら6)。 */
  landingOptions: { mean: number; median: number };
  /** 分岐点のうち駅マスの割合。 */
  branchStationShare: number;
  /** 駅マスのうち分岐点になっている割合。 */
  stationBranchShare: number;
  /** 色マスのうち分岐点になっている割合。 */
  colorBranchShare: number;
  /** 分岐点のうち、2マス以内に駅がある割合。 */
  branchNearStation: number;
  /** 行き止まりのうち、先端が駅である割合。 */
  deadEndStationShare: number;
  /** 行き止まりの枝(先端から分岐点まで)の長さ(歩数)の中央値。 */
  deadEndBranchMedian: number;
  // 6章 分岐点の性質
  /** 分岐点の隣のマスのうち、駅の割合(分岐の先がすぐ駅に着く割合)。 */
  branchNeighborStationShare: number;
  /** 分岐点のうち、隣に青と赤の両方がある(青と赤のどちらへ行くかを選ばせる)割合。 */
  blueRedChoiceShare: number;
  /** 分岐点の隣のマスが赤である割合の、全マスの中の赤の割合に対する比。 */
  redAfterBranchLift: number;
  // 7章 止まる確率
  /** 駅から出発して、サイコロの数ごとに、1回の移動で止まるマスの種類の確率(全駅の平均)。 */
  landing: Record<DiceCount, Record<'station' | ColorKey, number>>;
  /** サイコロ1個で、駅ごとのマイナスマスに止まる確率の分布と、危ない駅(3割超)・安全な駅(1割未満)の割合。 */
  minusLanding1Die: { median: number; p10: number; p90: number; dangerShare: number; safeShare: number };
};

/** 盤面を、計算に使う形にする。航路の接続を特別な道とする。 */
export function metricGraphOf(board: Board): MetricGraph {
  return {
    squares: board.squares.map(({ id, kind }) => ({ id, kind })),
    links: board.links.map(({ a, b, sea }) => (sea ? { a, b, special: true } : { a, b })),
  };
}

const isColor = (kind: MetricSquareKind): kind is ColorKey => kind === 'plus' || kind === 'minus' || kind === 'card';

/** マスを 0 から振った番号で扱う、向きのないグラフ。 */
type Graph = {
  n: number;
  kind: MetricSquareKind[];
  adjacency: number[][];
  edges: [number, number][];
  /** 特別な道の接続("小さい番号,大きい番号")。 */
  special: Set<string>;
};

const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

function graphOf({ squares, links }: MetricGraph): Graph {
  const index = new Map(squares.map((s, i) => [s.id, i]));
  const adjacency: number[][] = squares.map(() => []);
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  const special = new Set<string>();
  for (const link of links) {
    const a = index.get(link.a);
    const b = index.get(link.b);
    if (a === undefined || b === undefined || a === b) continue;
    const key = edgeKey(a, b);
    if (link.special) special.add(key);
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push([a, b]);
    adjacency[a]!.push(b);
    adjacency[b]!.push(a);
  }
  return { n: squares.length, kind: squares.map((s) => s.kind), adjacency, edges, special };
}

/** 盤面から、設計ルールの数値を計算する。 */
export function measureDesign(metricGraph: MetricGraph): DesignMetrics {
  const g = graphOf(metricGraph);
  const { n, kind, adjacency } = g;
  const degree = adjacency.map((list) => list.length);
  const stations = range(n).filter((i) => kind[i] === 'station');
  const colored = range(n).filter((i) => isColor(kind[i]!));
  const color = (i: number): ColorKey => kind[i] as ColorKey;

  const colorShare = mapColors((c) => colored.filter((i) => kind[i] === c).length / Math.max(1, colored.length));

  // 区間の長さ: 駅・分岐点・行き止まりを端とする一本道(analyze.py。桃鉄のその他マスは端にしない)。
  const segmentLengths: Record<number, number> = {};
  let longSegments = 0;
  for (const path of walkPaths(adjacency, (i) => kind[i] === 'station' || degree[i] !== 2)) {
    const length = path.length - 2;
    segmentLengths[length] = (segmentLengths[length] ?? 0) + 1;
    const special = path.slice(1).every((id, k) => g.special.has(edgeKey(path[k]!, id)));
    if (length >= 6 && !special) longSegments++;
  }
  // 色の数を数える区間: 色マス以外のマス・分岐点・行き止まりで区切った色マスの連なり(stats_v2.py)。
  const segments = walkPaths(adjacency, (i) => !isColor(kind[i]!) || degree[i] !== 2)
    .map((p) => p.slice(1, -1))
    .filter((s) => s.length > 0);
  const routes = stationRoutes(g, stations);

  // 色の遷移
  const transitionCount = mapColors(() => mapColors(() => 0));
  let colorPairs = 0;
  let samePairs = 0;
  for (const [a, b] of g.edges) {
    if (!isColor(kind[a]!) || !isColor(kind[b]!)) continue;
    colorPairs++;
    if (kind[a] === kind[b]) samePairs++;
    transitionCount[color(a)][color(b)]++;
    transitionCount[color(b)][color(a)]++;
  }
  const transition = mapColors((a) => {
    const total = COLOR_KEYS.reduce((s, b) => s + transitionCount[a][b], 0);
    return mapColors((b) => transitionCount[a][b] / Math.max(1, total));
  });
  const besideStations = stations.flatMap((s) => adjacency[s]!.filter((i) => isColor(kind[i]!)));
  const nextToStation = mapColors((c) => besideStations.filter((i) => kind[i] === c).length / Math.max(1, besideStations.length));

  // 路線網の形
  const components = connectedComponents(adjacency);
  const edgeCount = g.edges.length;
  const loops = edgeCount - n + components.length;
  const capped = degree.map((d) => Math.min(d, 4));
  const degreeShare = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const d of capped) if (d >= 1) degreeShare[d as 1 | 2 | 3 | 4] += 1 / n;
  const branches = range(n).filter((i) => degree[i]! >= 3);

  const junctionPaths = walkPaths(adjacency, (i) => degree[i] !== 2);
  const gaps = junctionPaths.filter((p) => degree[p[0]!]! >= 3 && degree[p.at(-1)!]! >= 3).map((p) => p.length - 1);
  const branchGap = shareByBin(gaps, BRANCH_GAP_BINS, (gap) =>
    gap <= 3 ? String(gap) : gap <= 5 ? '4-5' : gap <= 9 ? '6-9' : '10+',
  );
  const cycles = minimumCycleBasisLengths(degree, junctionPaths, components);
  const loopSize = shareByBin(cycles, LOOP_SIZE_BINS, (size) =>
    size <= 4 ? '04' : size <= 8 ? '05-08' : size <= 12 ? '09-12' : size <= 20 ? '13-20' : size <= 40 ? '21-40' : '41+',
  );
  const { articulation, bridges } = cutsOf(adjacency);
  // ループに含まれるマス = 1本切っても分かれない接続の端にあるマス(どのループの組でも同じ)。
  const onLoop = new Set<number>();
  for (const [a, b] of g.edges) {
    if (!bridges.has(edgeKey(a, b))) onLoop.add(a).add(b);
  }

  const walks = walkModel(adjacency);
  const choices = Object.fromEntries(
    DICE_COUNTS.map((dice) => [dice, choicesPerMove(walks, stations, dice)]),
  ) as DesignMetrics['choices'];
  const landingCounts = stations.map((s) => sum(range(6).map((k) => landingSet(adjacency, s, k + 1).size)));

  const nearestStation = distancesFrom(adjacency, stations);
  const branchNeighbors = branches.flatMap((b) => adjacency[b]!);
  const neighborShare = (k: MetricSquareKind) =>
    branchNeighbors.filter((i) => kind[i] === k).length / Math.max(1, branchNeighbors.length);
  const deadEnds = range(n).filter((i) => degree[i] === 1);

  const { landing, minusPerStation } = landingProbabilities(walks, kind, components, stations);
  const minus = [...minusPerStation].sort((a, b) => a - b);

  return {
    squares: n,
    stations: stations.length,
    links: edgeCount,
    stationShare: stations.length / Math.max(1, n),
    colorShare,
    segmentLengths,
    longSegments,
    transition,
    sameAdjacent: samePairs / Math.max(1, colorPairs),
    nextToStation,
    segmentColors: colorCounts(segments, color),
    routeColors: colorCounts(routes, color),
    edgesPerSquare: edgeCount / Math.max(1, n),
    loops,
    loopsPer100: (100 * loops) / Math.max(1, n),
    degreeShare,
    branchPer100: (100 * branches.length) / Math.max(1, n),
    branchGap,
    loopSize,
    loopSizeMedian: quantile([...cycles].sort((a, b) => a - b), 0.5),
    onLoopShare: onLoop.size / Math.max(1, n),
    articulationShare: articulation.size / Math.max(1, n),
    bridgeShare: bridges.size / Math.max(1, edgeCount),
    choices,
    landingOptions: {
      mean: sum(landingCounts) / Math.max(1, landingCounts.length),
      median: quantile([...landingCounts].sort((a, b) => a - b), 0.5),
    },
    branchStationShare: branches.filter((i) => kind[i] === 'station').length / Math.max(1, branches.length),
    stationBranchShare: stations.filter((i) => degree[i]! >= 3).length / Math.max(1, stations.length),
    colorBranchShare: colored.filter((i) => degree[i]! >= 3).length / Math.max(1, colored.length),
    branchNearStation: branches.filter((b) => (nearestStation[b] ?? Infinity) <= 2).length / Math.max(1, branches.length),
    deadEndStationShare: deadEnds.filter((i) => kind[i] === 'station').length / Math.max(1, deadEnds.length),
    deadEndBranchMedian: quantile(deadEnds.map((i) => deadEndBranchLength(adjacency, degree, i)).sort((a, b) => a - b), 0.5),
    branchNeighborStationShare: neighborShare('station'),
    blueRedChoiceShare:
      branches.filter((b) => {
        const kinds = new Set(adjacency[b]!.map((i) => kind[i]));
        return kinds.has('plus') && kinds.has('minus');
      }).length / Math.max(1, branches.length),
    redAfterBranchLift: neighborShare('minus') / Math.max(Number.MIN_VALUE, kind.filter((k) => k === 'minus').length / n),
    landing,
    minusLanding1Die: {
      median: quantile(minus, 0.5),
      p10: quantile(minus, 0.1),
      p90: quantile(minus, 0.9),
      dangerShare: minus.filter((p) => p > 0.3).length / Math.max(1, minus.length),
      safeShare: minus.filter((p) => p < 0.1).length / Math.max(1, minus.length),
    },
  };
}

// ---------------------------------------------------------------- 小さな道具

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const sum = (values: number[]): number => values.reduce((s, v) => s + v, 0);

function mapColors<T>(f: (c: ColorKey) => T): Record<ColorKey, T> {
  return { plus: f('plus'), minus: f('minus'), card: f('card') };
}

/** 並べ終えた値の分位点(numpy.percentile の既定と同じ、線形補間)。値がなければ 0。 */
function quantile(sortedValues: number[], q: number): number {
  if (sortedValues.length === 0) return 0;
  const position = (sortedValues.length - 1) * q;
  const lo = Math.floor(position);
  const hi = Math.ceil(position);
  return sortedValues[lo]! + (sortedValues[hi]! - sortedValues[lo]!) * (position - lo);
}

function shareByBin<B extends string>(values: number[], bins: readonly B[], binOf: (v: number) => string): Record<B, number> {
  const shares = Object.fromEntries(bins.map((b) => [b, 0])) as Record<B, number>;
  for (const v of values) shares[binOf(v) as B] += 1 / values.length;
  return shares;
}

/**
 * 端のマスどうしを結ぶ一本道を、すべてたどる。端でないマスは接続がちょうど2本のマス。
 * 道は両端を含むマスの並びで、1本の道を1回だけ返す。端を含まない輪(端のない塊)はたどらない。
 */
function walkPaths(adjacency: number[][], isEnd: (i: number) => boolean): number[][] {
  const paths: number[][] = [];
  const seen = new Set<string>();
  adjacency.forEach((neighbors, start) => {
    if (!isEnd(start)) return;
    for (const first of neighbors) {
      if (seen.has(`${start}>${first}`)) continue;
      const path = [start];
      let previous = start;
      let current = first;
      while (!isEnd(current)) {
        path.push(current);
        const next = adjacency[current]!.find((i) => i !== previous)!;
        previous = current;
        current = next;
      }
      path.push(current);
      seen.add(`${path[0]}>${path[1]}`);
      seen.add(`${path.at(-1)}>${path.at(-2)}`);
      paths.push(path);
    }
  });
  return paths;
}

/** 駅間ルート: 駅から色マスだけを通って別の駅へ着く道(色マス1〜12個)。同じ道を逆向きに数えない。 */
function stationRoutes(g: Graph, stations: number[]): number[][] {
  const MAX_COLORED = 12;
  const routes: number[][] = [];
  const seen = new Set<string>();
  const path: number[] = [];
  const onPath = new Set<number>();
  const visit = (start: number, current: number): void => {
    for (const next of g.adjacency[current]!) {
      if (onPath.has(next) || next === start) continue;
      if (g.kind[next] === 'station') {
        if (path.length === 0) continue;
        const inner = start < next ? path : [...path].reverse();
        const key = `${Math.min(start, next)}|${Math.max(start, next)}|${inner.join(',')}`;
        if (!seen.has(key)) {
          seen.add(key);
          routes.push([...path]);
        }
      } else if (isColor(g.kind[next]!) && path.length < MAX_COLORED) {
        path.push(next);
        onPath.add(next);
        visit(start, next);
        path.pop();
        onPath.delete(next);
      }
    }
  };
  for (const s of stations) visit(s, s);
  return routes;
}

function colorCounts(units: number[][], color: (i: number) => ColorKey): Record<ColorCountBin, ColorCountShare> {
  const binOf = (length: number): ColorCountBin | undefined =>
    length === 2 ? '2' : length === 3 ? '3' : length === 4 ? '4' : length <= 6 && length >= 5 ? '5-6' : length >= 7 ? '7+' : undefined;
  const counts = Object.fromEntries(COLOR_COUNT_BINS.map((b) => [b, [0, 0, 0, 0]])) as Record<ColorCountBin, number[]>;
  for (const unit of units) {
    const bin = binOf(unit.length);
    if (!bin) continue;
    counts[bin][0]!++;
    counts[bin][new Set(unit.map(color)).size]!++;
  }
  return Object.fromEntries(
    COLOR_COUNT_BINS.map((bin) => {
      const [total, one, two, three] = counts[bin] as [number, number, number, number];
      const share = (k: number) => k / Math.max(1, total);
      return [bin, { n: total, one: share(one), two: share(two), three: share(three) }];
    }),
  ) as Record<ColorCountBin, ColorCountShare>;
}

function connectedComponents(adjacency: number[][]): number[][] {
  const component = new Array<number>(adjacency.length).fill(-1);
  const components: number[][] = [];
  for (let start = 0; start < adjacency.length; start++) {
    if (component[start] !== -1) continue;
    const members = [start];
    component[start] = components.length;
    for (let head = 0; head < members.length; head++) {
      for (const next of adjacency[members[head]!]!) {
        if (component[next] === -1) {
          component[next] = components.length;
          members.push(next);
        }
      }
    }
    components.push(members);
  }
  return components;
}

/** 行き止まり end から、一本道をたどって分岐点(か、もう一方の行き止まり)に着くまでの歩数。 */
function deadEndBranchLength(adjacency: number[][], degree: number[], end: number): number {
  let steps = 0;
  let previous = -1;
  let current = end;
  for (;;) {
    const onward = adjacency[current]!.filter((i) => i !== previous);
    if (onward.length !== 1 || (current !== end && degree[current]! >= 3)) return steps;
    previous = current;
    current = onward[0]!;
    steps++;
    if (degree[current]! >= 3) return steps;
  }
}

/** 複数のマスから、ほかの各マスまでの最短の歩数。着けないマスは undefined。 */
function distancesFrom(adjacency: number[][], sources: number[]): (number | undefined)[] {
  const distance: (number | undefined)[] = new Array(adjacency.length).fill(undefined);
  const queue = [...sources];
  for (const s of sources) distance[s] = 0;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!;
    for (const next of adjacency[i]!) {
      if (distance[next] === undefined) {
        distance[next] = distance[i]! + 1;
        queue.push(next);
      }
    }
  }
  return distance;
}

/** 関節点と、1本切ると分かれる接続(橋)。深さ優先探索の low-link で求める(再帰を使わない)。 */
function cutsOf(adjacency: number[][]): { articulation: Set<number>; bridges: Set<string> } {
  const n = adjacency.length;
  const order = new Array<number>(n).fill(-1);
  const low = new Array<number>(n).fill(0);
  const articulation = new Set<number>();
  const bridges = new Set<string>();
  let counter = 0;
  for (let root = 0; root < n; root++) {
    if (order[root] !== -1) continue;
    order[root] = low[root] = counter++;
    let rootChildren = 0;
    const stack: { node: number; parent: number; next: number }[] = [{ node: root, parent: -1, next: 0 }];
    while (stack.length > 0) {
      const frame = stack.at(-1)!;
      const neighbors = adjacency[frame.node]!;
      if (frame.next < neighbors.length) {
        const child = neighbors[frame.next++]!;
        if (child === frame.parent) continue;
        if (order[child] === -1) {
          order[child] = low[child] = counter++;
          if (frame.node === root) rootChildren++;
          stack.push({ node: child, parent: frame.node, next: 0 });
        } else {
          low[frame.node] = Math.min(low[frame.node]!, order[child]!);
        }
        continue;
      }
      stack.pop();
      const parent = frame.parent;
      if (parent === -1) continue;
      low[parent] = Math.min(low[parent]!, low[frame.node]!);
      if (low[frame.node]! > order[parent]!) bridges.add(edgeKey(parent, frame.node));
      if (parent !== root && low[frame.node]! >= order[parent]!) articulation.add(parent);
    }
    if (rootChildren >= 2) articulation.add(root);
  }
  return { articulation, bridges };
}

/**
 * 最小のループの組(最小閉路基底)の、ループの大きさ(マスの数)の一覧。
 * 一本道をまとめた骨格のグラフ(分岐点・行き止まりと、その間の道)の上で、Horton の方法で求める。
 * 各点からの最短路の木で作った候補の閉路を短い順に並べ、それまでに選んだ閉路と独立なもの(GF(2) の掃き出し)を選ぶ。
 */
function minimumCycleBasisLengths(
  degree: number[],
  junctionPaths: number[][],
  components: number[][],
): number[] {
  const lengths: number[] = [];
  // 分岐点も行き止まりもない塊は、それ自体が1つの輪。
  for (const members of components) {
    if (members.length >= 3 && members.every((i) => degree[i] === 2)) lengths.push(members.length);
  }
  const nodes = [...new Set(junctionPaths.flatMap((p) => [p[0]!, p.at(-1)!]))];
  const nodeIndex = new Map(nodes.map((v, k) => [v, k]));
  const edges = junctionPaths.map((p) => ({ a: nodeIndex.get(p[0]!)!, b: nodeIndex.get(p.at(-1)!)!, w: p.length - 1 }));
  const incident: number[][] = nodes.map(() => []);
  edges.forEach(({ a, b }, e) => {
    incident[a]!.push(e);
    if (a !== b) incident[b]!.push(e);
  });
  const skeletonComponents = connectedComponents(nodes.map((_, v) => incident[v]!.map((e) => other(edges[e]!, v))));
  const target = edges.length - nodes.length + skeletonComponents.length;
  if (target === 0) return lengths;

  const words = Math.ceil(edges.length / 32);
  type Candidate = { length: number; bits: Uint32Array };
  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  const addCandidate = (length: number, edgeIds: number[]): void => {
    const bits = new Uint32Array(words);
    for (const e of edgeIds) bits[e >>> 5]! ^= 1 << (e & 31);
    const key = bits.join(',');
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ length, bits });
  };
  edges.forEach(({ a, b, w }, e) => {
    if (a === b) addCandidate(w, [e]);
  });

  for (let root = 0; root < nodes.length; root++) {
    const tree = shortestPathTree(nodes.length, edges, incident, root);
    const pathEdges = (v: number): number[] => {
      const list: number[] = [];
      for (let x = v; x !== root; x = other(edges[tree.parentEdge[x]!]!, x)) list.push(tree.parentEdge[x]!);
      return list;
    };
    edges.forEach(({ a, b, w }, e) => {
      if (a === b || tree.distance[a] === Infinity) return;
      if (tree.parentEdge[a] === e || tree.parentEdge[b] === e) return;
      // 根から両端への道が、根のほかに同じ点を通らないときだけ、閉路になる。
      if (a !== root && b !== root && tree.firstHop[a] === tree.firstHop[b]) return;
      addCandidate(tree.distance[a]! + tree.distance[b]! + w, [...pathEdges(a), ...pathEdges(b), e]);
    });
  }
  candidates.sort((x, y) => x.length - y.length);

  // GF(2) の掃き出し: 基底の各ベクトルは、先頭の1の位置(pivot)で引けるように持つ。
  const basis = new Map<number, Uint32Array>();
  for (const { length, bits } of candidates) {
    const vector = bits.slice();
    let pivot = highestBit(vector);
    while (pivot >= 0 && basis.has(pivot)) {
      const row = basis.get(pivot)!;
      for (let k = 0; k < words; k++) vector[k]! ^= row[k]!;
      pivot = highestBit(vector);
    }
    if (pivot < 0) continue;
    basis.set(pivot, vector);
    lengths.push(length);
    if (basis.size === target) break;
  }
  return lengths;
}

const other = (edge: { a: number; b: number }, v: number): number => (edge.a === v ? edge.b : edge.a);

function highestBit(bits: Uint32Array): number {
  for (let k = bits.length - 1; k >= 0; k--) {
    if (bits[k] !== 0) return k * 32 + 31 - Math.clz32(bits[k]!);
  }
  return -1;
}

/** 重みつきの最短路の木(点の数が少ないので、単純なダイクストラ法)。firstHop は根の次に通る点。 */
function shortestPathTree(
  n: number,
  edges: { a: number; b: number; w: number }[],
  incident: number[][],
  root: number,
): { distance: number[]; parentEdge: number[]; firstHop: number[] } {
  const distance = new Array<number>(n).fill(Infinity);
  const parentEdge = new Array<number>(n).fill(-1);
  const firstHop = new Array<number>(n).fill(-1);
  const done = new Array<boolean>(n).fill(false);
  distance[root] = 0;
  for (;;) {
    let v = -1;
    for (let k = 0; k < n; k++) if (!done[k] && distance[k]! < Infinity && (v < 0 || distance[k]! < distance[v]!)) v = k;
    if (v < 0) break;
    done[v] = true;
    for (const e of incident[v]!) {
      const u = other(edges[e]!, v);
      const d = distance[v]! + edges[e]!.w;
      if (d < distance[u]!) {
        distance[u] = d;
        parentEdge[u] = e;
        firstHop[u] = v === root ? u : firstHop[v]!;
      }
    }
  }
  return { distance, parentEdge, firstHop };
}

// ---------------------------------------------------------------- サイコロの移動
// 移動中は来たマスへ戻れない。行き止まりでは折り返す。分岐ではどの方向も等しい確率で選ぶ。駅から出発するときは全方向に等しい確率。

/** 状態(今いるマス、直前のマス)ごとの、次の状態の一覧。状態の番号は、向きのある接続の番号。 */
type WalkModel = { at: number[]; next: number[][]; fromStart: number[][] };

function walkModel(adjacency: number[][]): WalkModel {
  const at: number[] = [];
  const stateOf = new Map<string, number>();
  adjacency.forEach((neighbors, previous) => {
    for (const current of neighbors) {
      stateOf.set(`${current}<${previous}`, at.length);
      at.push(current);
    }
  });
  const previousOf: number[] = [];
  adjacency.forEach((neighbors, previous) => neighbors.forEach(() => previousOf.push(previous)));
  const next = at.map((current, state) => {
    const previous = previousOf[state]!;
    const onward = adjacency[current]!.filter((i) => i !== previous);
    return (onward.length > 0 ? onward : [previous]).map((i) => stateOf.get(`${i}<${current}`)!);
  });
  const fromStart = adjacency.map((neighbors, start) => neighbors.map((i) => stateOf.get(`${i}<${start}`)!));
  return { at, next, fromStart };
}

/** サイコロ dice 個の出目の合計の確率(添字が合計)。 */
function diceDistribution(dice: number): number[] {
  let distribution = [1];
  for (let k = 0; k < dice; k++) {
    const nextDistribution = new Array<number>(distribution.length + 6).fill(0);
    distribution.forEach((p, total) => {
      for (let face = 1; face <= 6; face++) nextDistribution[total + face]! += p / 6;
    });
    distribution = nextDistribution;
  }
  return distribution;
}

/**
 * 駅(全駅から等しい確率で選ぶ)から出発して、サイコロ dice 個の移動で分岐を選ぶ回数の平均と、一度も選べない確率。
 * 分析は試行で求めているが、ここでは確率を正確に計算する。
 */
function choicesPerMove(model: WalkModel, stations: number[], dice: number): { meanChoices: number; noChoice: number } {
  const distribution = diceDistribution(dice);
  const maxSteps = distribution.length - 1;
  // 出発の直後(直前のマスなし)は、接続の本数で選ぶかどうかが決まる。
  let all = new Map<number, number>();
  let unchosen = new Map<number, number>();
  let choiceAt = 0;
  let unchosenTotal = 0;
  const choiceByStep: number[] = [];
  const unchosenAfter: number[] = [1];
  for (const s of stations) {
    const starts = model.fromStart[s]!;
    const p = 1 / stations.length;
    if (starts.length >= 2) choiceAt += p;
    for (const state of starts) {
      add(all, state, p / starts.length);
      if (starts.length < 2) add(unchosen, state, p / starts.length);
    }
  }
  choiceByStep.push(choiceAt);
  unchosenTotal = sum([...unchosen.values()]);
  unchosenAfter.push(unchosenTotal);
  for (let step = 1; step < maxSteps; step++) {
    const nextAll = new Map<number, number>();
    const nextUnchosen = new Map<number, number>();
    choiceAt = 0;
    for (const [state, p] of all) {
      const onward = model.next[state]!;
      if (onward.length >= 2) choiceAt += p;
      for (const to of onward) add(nextAll, to, p / onward.length);
    }
    for (const [state, p] of unchosen) {
      const onward = model.next[state]!;
      if (onward.length < 2) for (const to of onward) add(nextUnchosen, to, p);
    }
    choiceByStep.push(choiceAt);
    all = nextAll;
    unchosen = nextUnchosen;
    unchosenAfter.push(sum([...unchosen.values()]));
  }
  let meanChoices = 0;
  let noChoice = 0;
  distribution.forEach((p, steps) => {
    if (p === 0) return;
    meanChoices += p * sum(choiceByStep.slice(0, steps));
    noChoice += p * unchosenAfter[steps]!;
  });
  return { meanChoices, noChoice };
}

function add(map: Map<number, number>, key: number, value: number): void {
  map.set(key, (map.get(key) ?? 0) + value);
}

/** マス start から、ちょうど steps 歩で止まれるマス。 */
function landingSet(adjacency: number[][], start: number, steps: number): Set<number> {
  const out = new Set<number>();
  const stack: [number, number, number][] = [[start, -1, 0]];
  while (stack.length > 0) {
    const [current, previous, k] = stack.pop()!;
    if (k === steps) {
      out.add(current);
      continue;
    }
    const onward = adjacency[current]!.filter((i) => i !== previous);
    // 行き止まりでは引き返す。どこにもつながらないマス(作業中の盤面の島の駅など)からは動けない。
    const moves = onward.length > 0 ? onward : previous >= 0 ? [previous] : [];
    for (const next of moves) stack.push([next, current, k + 1]);
  }
  return out;
}

/**
 * いちばん大きな塊の駅から出発して、サイコロ1〜5個の移動で止まるマスの種類の確率(駅の平均)と、
 * サイコロ1個で駅ごとにマイナスマスに止まる確率。
 */
function landingProbabilities(
  model: WalkModel,
  kind: MetricSquareKind[],
  components: number[][],
  stations: number[],
): { landing: DesignMetrics['landing']; minusPerStation: number[] } {
  const main = new Set(components.reduce((a, b) => (b.length > a.length ? b : a), [] as number[]));
  const starts = stations.filter((s) => main.has(s));
  const distributions = DICE_COUNTS.map(diceDistribution);
  const maxSteps = distributions.at(-1)!.length - 1;
  const empty = () => ({ station: 0, plus: 0, minus: 0, card: 0 });
  const landing = Object.fromEntries(DICE_COUNTS.map((d) => [d, empty()])) as DesignMetrics['landing'];
  const minusPerStation: number[] = [];
  for (const s of starts) {
    const firsts = model.fromStart[s]!;
    let p = new Map<number, number>();
    for (const state of firsts) add(p, state, 1 / firsts.length);
    const byStep: Record<string, number>[] = [{}];
    for (let step = 1; step <= maxSteps; step++) {
      const kinds: Record<string, number> = {};
      for (const [state, q] of p) {
        const k = kind[model.at[state]!]!;
        kinds[k] = (kinds[k] ?? 0) + q;
      }
      byStep.push(kinds);
      const next = new Map<number, number>();
      for (const [state, q] of p) {
        const onward = model.next[state]!;
        for (const to of onward) add(next, to, q / onward.length);
      }
      p = next;
    }
    DICE_COUNTS.forEach((dice, k) => {
      const at = empty();
      distributions[k]!.forEach((q, steps) => {
        for (const key of ['station', 'plus', 'minus', 'card'] as const) at[key] += q * (byStep[steps]?.[key] ?? 0);
      });
      for (const key of ['station', 'plus', 'minus', 'card'] as const) landing[dice][key] += at[key] / starts.length;
      if (dice === 1) minusPerStation.push(at.minus);
    });
  }
  return { landing, minusPerStation };
}
