import type { ColorKey } from '../../src/board/design-metrics';
import { gridPointKey as pointKey, gridPositionOf, MAX_STATION_SHIFT, type GridPoint } from '../../src/board/grid';
import type { Link } from '../../src/board/types';
import type { WorkingBoardData, WorkingPlainSquare, WorkingStation } from '../../src/board/working';
import { colorSections } from './colors';
import { placeStations, type StationIssue } from './place-stations';
import { chooseSquares, findRoute, gridDistance, MAX_GAP, squareRange } from './route';
import { createRng, pickOne, pickWeighted, type Rng } from './rng';

/** 駅の一覧の1駅: 作業用の盤面の駅から、格子点を除いたもの(格子点は生成で決める)。 */
export type StationInput = Omit<WorkingStation, 'col' | 'row'>;

/** 駅のつながり(01 の方法で求めた、直接つながる駅の組)。 */
export type LinkInput = { a: string; b: string };

/** 格子点を [col, row] で書いたもの。 */
type PointText = [number, number];

/** 分岐する線の端: 駅の ID か、マスの位置(squares)で指定したマスの格子点。 */
export type BranchEnd = string | PointText;

/**
 * 手で書いた指定: 人の判断で直した所。生成スクリプトに渡し、作り直しても(種を変えても)残る。
 * 駅の組は "a|b" と書き、マスの位置と色は、先に書いた駅の側から順に並べる。
 */
export type ManualSpec = {
  /** 指定の理由などの、人が読むための説明。生成には使わない。 */
  notes?: string[];
  /** 駅を置く格子点。 */
  positions?: Record<string, PointText>;
  /** 足す線(駅の組)。 */
  addLinks?: [string, string][];
  /** 減らす線(駅の組)。 */
  removeLinks?: [string, string][];
  /** 駅間に置くマスの格子点。つながったマスどうしは同じ列か同じ行にし、曲がる所にはマスを置く。 */
  squares?: Record<string, PointText[]>;
  /** 駅間に置くマスの色。数は、その駅間のマスの数と同じにする。 */
  colors?: Record<string, ColorKey[]>;
  /**
   * 駅以外のマスで分岐する線(駅とマス、マスとマス)。端のマスは、作り直しても同じ格子点に置かれるよう、
   * マスの位置(squares)で指定したマスにする。線の上のマスの数と位置・色は、ほかの駅間と同じように決める。
   */
  branchLinks?: [BranchEnd, BranchEnd][];
};

export type GenerateInput = {
  startStationId: string;
  stations: StationInput[];
  links: LinkInput[];
  manual?: ManualSpec;
  seed: number;
};

/** つなげなかった線。noRoute はほかのマスや経路、海に阻まれた線、unknownStation は駅の一覧にない駅を含む線。 */
export type UnroutedLink = { a: string; b: string; reason: 'noRoute' | 'unknownStation' };

export type GenerationReport = {
  /** 実際の位置から1格子以内に置けなかった駅(仕様の「利用者に判断を仰ぐ項目」4)。 */
  stationIssues: StationIssue[];
  unroutedLinks: UnroutedLink[];
  /** 線が5本以上ある駅。格子では1駅から縦横の4本までしか線を出せないので、どれかはつなげない。 */
  crowdedStations: { id: string; links: number }[];
  /** 経路の上で最少でも6マス以上になる駅間(特別な道でないのに長い区間になる)。squares はその駅間のマスの数。 */
  longLinks: { a: string; b: string; squares: number }[];
  /** 手で書いた指定のうち、使えなかったもの・設計ルールや検証に合わないもの(合わないものは指定どおりに置く)。 */
  manualIssues: string[];
  /** 駅以外のマスの数の目標(駅マスが全体の約4割になる数)と、置いた数。 */
  colorSquares: { target: number; placed: number };
};

/** 全マスのうち駅マスの割合の目標(設計ルール1章)。 */
const STATION_SHARE = 0.4;

/**
 * 区間の長さの上限。6マス以上の区間は特別な道だけ(設計ルール3章)。
 * 生成する盤面では、手で書いた分岐(branchLinks)を除いて分岐が駅でしか起きないので、駅間をそのまま区間として扱う。
 */
const MAX_SECTION = 5;

/**
 * 区間の長さ(0〜5マス)の出やすさ。桃鉄2の東日本編・西日本編の、5マス以下の区間の数(design-metrics の segmentLengths)。
 * まずこの割合で駅間ごとの長さを引き、そのあと盤面全体のマスの数に合わせて増減する。
 */
const SECTION_LENGTH_WEIGHTS = [960, 346, 156, 76, 31, 23];

/** 1駅から出せる線の数(縦横の4方向)。 */
const MAX_LINKS_PER_STATION = 4;

/** 線を引く順を変えて試す回数。つなげない線が最も少なく、経路の合計が最も短い結果を使う。 */
const ROUTING_ATTEMPTS = 30;

/** 駅の組の名前("a|b"。駅の ID の順)。 */
export const pairKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** 駅の組を、駅の ID の順に並べる。 */
const orderedPair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);
const toPoint = ([col, row]: PointText): GridPoint => ({ col, row });

/** 手で書いた "x|y" の指定を、駅の ID の順の組の向きに直して引く。 */
function manualFor<T>(table: Record<string, T[]> | undefined, a: string, b: string): T[] | undefined {
  for (const [key, value] of Object.entries(table ?? {})) {
    const [x, y] = key.split('|');
    if (x === a && y === b) return [...value];
    if (x === b && y === a) return [...value].reverse();
  }
  return undefined;
}

/** 駅間: 駅の ID の順の2駅と、経路(1格子ずつの格子点の並び)、置くマスの数の範囲。 */
type RoutedLink = {
  a: string;
  b: string;
  path: GridPoint[];
  /** 手で書いたマスの位置。あれば、マスの数と位置はこれで決まる。 */
  fixedSquares?: GridPoint[];
  fixedColors?: ColorKey[];
  min: number;
  max: number;
};

/**
 * 駅の一覧と駅のつながり、手で書いた指定から、作業用の盤面を作る。
 * 1. 駅を、実際の位置から1格子以内の陸の格子点に置く(place-stations.ts)。
 * 2. 駅のつながりごとに、縦横の線で経路を引く。ほかのマスや経路とは重ならず、曲がる所にはマスを置く(route.ts)。
 * 3. 駅間ごとのマスの数を、区間の長さの出やすさで引き、駅マスが全体の約4割になるように増減する。
 *    実際の距離には比例させず、経路の長さと地形(陸の格子点)で置ける範囲に収める。
 * 4. 色を設計ルール4-6の手順で置く(colors.ts)。手で書いた分岐の線も、端から端までを1つの区間として扱う
 *    (分岐の端のマスで区切られる区間は、ここでは分けない。区間ごとの数値は検査の報告で見る)。
 * 乱数は input.seed から作るので、同じ入力と種からは同じ盤面ができる。
 */
export function generateBoard(
  input: GenerateInput,
  isLand: (point: GridPoint) => boolean,
): { data: WorkingBoardData; report: GenerationReport } {
  const manual = input.manual ?? {};
  const manualIssues: string[] = [];
  const stationIds = new Set(input.stations.map((s) => s.id));
  const knownStation = (id: string, where: string) => {
    if (stationIds.has(id)) return true;
    manualIssues.push(`${where}: 駅 ${id} は駅の一覧にありません`);
    return false;
  };

  // 1. 駅の配置
  const fixedPositions: Record<string, GridPoint> = {};
  for (const [id, point] of Object.entries(manual.positions ?? {})) {
    if (knownStation(id, '駅の位置')) fixedPositions[id] = toPoint(point);
  }
  const placement = placeStations(input.stations, isLand, fixedPositions);
  manualIssues.push(...positionIssues(input.stations, fixedPositions, isLand));

  // 駅のつながりに、足す線・減らす線を当てる。
  const pairs = new Map<string, [string, string]>();
  for (const { a, b } of input.links) pairs.set(pairKey(a, b), orderedPair(a, b));
  for (const [a, b] of manual.addLinks ?? []) {
    if (knownStation(a, '足す線') && knownStation(b, '足す線')) pairs.set(pairKey(a, b), orderedPair(a, b));
  }
  for (const [a, b] of manual.removeLinks ?? []) {
    if (!pairs.delete(pairKey(a, b))) manualIssues.push(`減らす線: ${a}–${b} は駅のつながりにありません`);
  }
  for (const [where, table] of [
    ['マスの位置', manual.squares],
    ['色', manual.colors],
  ] as const) {
    for (const key of Object.keys(table ?? {})) {
      const [a = '', b = ''] = key.split('|');
      if (!pairs.has(pairKey(a, b))) manualIssues.push(`${where}: ${key} は駅のつながりにありません`);
    }
  }

  const unroutedLinks: UnroutedLink[] = [];
  const links = [...pairs.entries()]
    .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
    .map(([, pair]) => pair)
    .filter(([a, b]) => {
      if (stationIds.has(a) && stationIds.has(b)) return true;
      unroutedLinks.push({ a, b, reason: 'unknownStation' });
      return false;
    });

  // 2. 経路
  const stationAt = new Set([...placement.points.values()].map(pointKey));
  const used = new Set(stationAt);
  const routed: RoutedLink[] = [];
  const toRoute: [string, string][] = [];
  for (const [a, b] of links) {
    const fixed = manualFor(manual.squares, a, b);
    const path = fixed && manualPath(placement.points.get(a)!, fixed.map(toPoint), placement.points.get(b)!, used);
    if (fixed && !path) manualIssues.push(`マスの位置: ${a}|${b} のマスは、縦横の線でつなげないか、ほかのマスや経路と重なります`);
    if (!path) {
      toRoute.push([a, b]);
      continue;
    }
    for (const p of path.slice(1, -1)) used.add(pointKey(p));
    manualIssues.push(...squaresIssues(`${a}|${b}`, path, fixed!.map(toPoint), isLand));
    const n = fixed!.length;
    routed.push({ a, b, path, fixedSquares: fixed!.map(toPoint), min: n, max: n });
  }

  // 駅以外のマスで分岐する線。端のマスは、マスの位置で指定したマス(ID は駅間の ID と、駅から何番目か)。
  const ends = new Map(placement.points);
  const pinnedSquareAt = new Map<string, string>();
  for (const link of routed) {
    link.fixedSquares!.forEach((p, k) => pinnedSquareAt.set(pointKey(p), `${link.a}.${link.b}.${k + 1}`));
  }
  const endOf = (end: BranchEnd): string | undefined => {
    if (typeof end === 'string') return knownStation(end, '分岐') ? end : undefined;
    const id = pinnedSquareAt.get(pointKey(toPoint(end)));
    if (!id) manualIssues.push(`分岐: (${end[0]}, ${end[1]}) に、マスの位置で指定したマスがありません`);
    else ends.set(id, toPoint(end));
    return id;
  };
  const branches: [string, string][] = [];
  for (const [x, y] of manual.branchLinks ?? []) {
    const a = endOf(x);
    const b = endOf(y);
    if (a && b) branches.push(orderedPair(a, b));
  }
  toRoute.push(...branches);

  const linkCount = new Map<string, number>();
  for (const [a, b] of [...links, ...branches]) for (const id of [a, b]) linkCount.set(id, (linkCount.get(id) ?? 0) + 1);
  const crowdedStations = input.stations
    .filter((s) => (linkCount.get(s.id) ?? 0) > MAX_LINKS_PER_STATION)
    .map((s) => ({ id: s.id, links: linkCount.get(s.id)! }));

  const auto = routeAll(toRoute, ends, used, isLand, createRng(input.seed));
  routed.push(...auto.routed);
  unroutedLinks.push(...auto.failed.map(([a, b]) => ({ a, b, reason: 'noRoute' as const })));
  routed.sort((x, y) => (pairKey(x.a, x.b) < pairKey(y.a, y.b) ? -1 : 1));

  for (const link of routed) {
    const colors = manualFor(manual.colors, link.a, link.b);
    if (!colors) continue;
    if (colors.length < link.min || colors.length > link.max) {
      manualIssues.push(`色: ${link.a}|${link.b} の色は ${colors.length} 個ですが、置けるマスは ${link.min}〜${link.max} 個です`);
      continue;
    }
    link.fixedColors = colors;
  }

  // 3. 駅間ごとのマスの数
  const target = Math.round((input.stations.length * (1 - STATION_SHARE)) / STATION_SHARE);
  const counts = allocateCounts(routed, target, createRng(input.seed + 1));

  // 4. 色
  const colors = colorSections(
    counts,
    createRng(input.seed + 2),
    routed.map((l) => l.fixedColors),
  );

  const stations: WorkingStation[] = input.stations.map((s) => ({ ...s, ...placement.points.get(s.id)! }));
  const squares: WorkingPlainSquare[] = [];
  const boardLinks: Link[] = [];
  routed.forEach((link, i) => {
    const points = link.fixedSquares ?? chooseSquares(link.path, isLand, counts[i]!);
    const ids = points.map((_, k) => `${link.a}.${link.b}.${k + 1}`);
    points.forEach((p, k) => squares.push({ id: ids[k]!, kind: colors[i]![k]!, ...p }));
    const chainIds = [link.a, ...ids, link.b];
    for (let k = 1; k < chainIds.length; k++) boardLinks.push({ a: chainIds[k - 1]!, b: chainIds[k]! });
  });

  return {
    data: { startStationId: input.startStationId, stations, squares, links: boardLinks },
    report: {
      stationIssues: placement.issues,
      unroutedLinks,
      crowdedStations,
      longLinks: routed.flatMap((l, i) => (counts[i]! > MAX_SECTION ? [{ a: l.a, b: l.b, squares: counts[i]! }] : [])),
      manualIssues,
      colorSquares: { target, placed: squares.length },
    },
  };
}

/** 手で書いた駅の位置のうち、ほかの指定と重なる・陸にない・実際の位置から1格子より遠いもの。 */
function positionIssues(
  stations: StationInput[],
  fixed: Record<string, GridPoint>,
  isLand: (point: GridPoint) => boolean,
): string[] {
  const issues: string[] = [];
  const owner = new Map<string, string>();
  for (const station of stations) {
    const point = fixed[station.id];
    if (!point) continue;
    const where = `駅の位置: ${station.id} (${point.col}, ${point.row})`;
    const other = owner.get(pointKey(point));
    if (other) issues.push(`${where} は ${other} と重なる`);
    else owner.set(pointKey(point), station.id);
    if (!station.island && !isLand(point)) issues.push(`${where} は海にある(小さな島の駅なら island を付ける)`);
    const real = gridPositionOf(station.lat, station.lon);
    const limit = MAX_STATION_SHIFT + 1e-9;
    if (Math.abs(real.col - point.col) > limit || Math.abs(real.row - point.row) > limit) {
      issues.push(`${where} は実際の位置 (${real.col.toFixed(2)}, ${real.row.toFixed(2)}) から1格子より遠い`);
    }
  }
  return issues;
}

/** 手で書いたマスの位置のうち、海にあるもの・接続が MAX_GAP 格子より長い所。 */
function squaresIssues(
  key: string,
  path: GridPoint[],
  squares: GridPoint[],
  isLand: (point: GridPoint) => boolean,
): string[] {
  const issues = squares
    .filter((p) => !isLand(p))
    .map((p) => `マスの位置: ${key} の (${p.col}, ${p.row}) は海にある`);
  const stops = [path[0]!, ...squares, path[path.length - 1]!];
  for (let i = 1; i < stops.length; i++) {
    const length = gridDistance(stops[i - 1]!, stops[i]!);
    if (length > MAX_GAP) issues.push(`マスの位置: ${key} の接続 ${length} 格子は、上限の ${MAX_GAP} 格子より長い`);
  }
  return issues;
}

/**
 * 手で書いたマスの位置から、1格子ずつの経路を作る。つながったマスどうしが同じ列か同じ行になく、
 * 経路がほかのマスや経路と重なるなら undefined。
 */
function manualPath(from: GridPoint, squares: GridPoint[], to: GridPoint, used: Set<string>): GridPoint[] | undefined {
  const stops = [from, ...squares, to];
  const path: GridPoint[] = [from];
  for (let i = 1; i < stops.length; i++) {
    const p = stops[i - 1]!;
    const q = stops[i]!;
    if ((p.col !== q.col && p.row !== q.row) || (p.col === q.col && p.row === q.row)) return undefined;
    const dc = Math.sign(q.col - p.col);
    const dr = Math.sign(q.row - p.row);
    for (let c = p.col + dc, r = p.row + dr; ; c += dc, r += dr) {
      path.push({ col: c, row: r });
      if (c === q.col && r === q.row) break;
    }
  }
  const interior = path.slice(1, -1);
  if (interior.some((p) => used.has(pointKey(p)))) return undefined;
  if (new Set(interior.map(pointKey)).size !== interior.length) return undefined;
  return path;
}

/**
 * 線を、引く順を変えながら ROUTING_ATTEMPTS 回引いてみて、つなげない線が最も少なく、
 * 同じ数なら、つなげない線がなるべく長い線(短い線を残す)で、経路の合計が最も短い結果を返す。
 * 最初は短い線から順に引く。2回目からは長さに乱数を掛けた順にし、1回おきに、前の回につなげなかった線を先に引く
 * (毎回先に引くと、長い線が優先されて短い線がつなげなくなる)。同じ長さの経路のうちどれを選ぶかも、回ごとの揺らぎで変える。
 */
function routeAll(
  links: [string, string][],
  points: Map<string, GridPoint>,
  used: Set<string>,
  isLand: (point: GridPoint) => boolean,
  rng: Rng,
): { routed: RoutedLink[]; failed: [string, string][] } {
  const distance = ([a, b]: [string, string]) => {
    return gridDistance(points.get(a)!, points.get(b)!);
  };
  let best: { routed: RoutedLink[]; failed: [string, string][]; failedDistance: number; length: number } | undefined;
  let lastFailed = new Set<string>();
  for (let attempt = 0; attempt < ROUTING_ATTEMPTS; attempt++) {
    const first = attempt === 0;
    const order = links
      .map((link) => ({
        link,
        weight: (attempt % 2 === 1 && lastFailed.has(pairKey(...link)) ? 0 : 1000) + distance(link) * (first ? 1 : 0.5 + rng()),
      }))
      .sort((x, y) => x.weight - y.weight)
      .map((x) => x.link);
    const salt = Math.floor(rng() * 0x7fffffff);
    const jitter = first ? undefined : (p: GridPoint) => hashUnit(p.col, p.row, salt);
    const taken = new Set(used);
    const routed: RoutedLink[] = [];
    const failed: [string, string][] = [];
    let length = 0;
    for (const [a, b] of order) {
      const path = findRoute(points.get(a)!, points.get(b)!, (p) => !taken.has(pointKey(p)), isLand, jitter);
      if (!path) {
        failed.push([a, b]);
        continue;
      }
      for (const p of path.slice(1, -1)) taken.add(pointKey(p));
      length += path.length;
      const { min, max } = squareRange(path, isLand);
      routed.push({ a, b, path, min, max });
    }
    const failedDistance = failed.reduce((sum, link) => sum + distance(link), 0);
    const better =
      !best ||
      failed.length < best.failed.length ||
      (failed.length === best.failed.length &&
        (failedDistance > best.failedDistance || (failedDistance === best.failedDistance && length < best.length)));
    if (better) best = { routed, failed, failedDistance, length };
    if (failed.length === 0 && first) break;
    lastFailed = new Set(failed.map((link) => pairKey(...link)));
  }
  return { routed: best?.routed ?? [], failed: [...(best?.failed ?? [])].sort() };
}

/** 格子点と salt から決まる、0以上1未満の値。 */
function hashUnit(col: number, row: number, salt: number): number {
  let h = Math.imul(col, 0x27d4eb2d) ^ Math.imul(row, 0x165667b1) ^ salt;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * 駅間ごとのマスの数を決める。まず区間の長さの出やすさ(SECTION_LENGTH_WEIGHTS)で引き、
 * 合計が target になるまで、マスの少ない駅間に足すか、多い駅間から減らす。
 * どの駅間も、経路に置ける範囲(min〜max)に収め、5マスを超えない(経路の上で最少でも5マスを超える駅間を除く)。
 */
function allocateCounts(links: RoutedLink[], target: number, rng: Rng): number[] {
  const cap = (l: RoutedLink) => (l.fixedColors || l.fixedSquares ? l.min : Math.max(l.min, Math.min(l.max, MAX_SECTION)));
  const counts = links.map((l) => {
    if (l.fixedSquares) return l.fixedSquares.length;
    if (l.fixedColors) return l.fixedColors.length;
    const hi = cap(l);
    const weights = SECTION_LENGTH_WEIGHTS.map((w, k) => (k >= l.min && k <= hi ? w : 0));
    return pickWeighted(rng, weights) ?? l.min;
  });
  const adjustable = links.map((l) => !l.fixedSquares && !l.fixedColors);
  const floor = (i: number) => links[i]!.min;
  for (let sum = counts.reduce((s, x) => s + x, 0); sum !== target; ) {
    const raising = sum < target;
    const candidates = counts
      .map((_, i) => i)
      .filter((i) => adjustable[i] && (raising ? counts[i]! < cap(links[i]!) : counts[i]! > floor(i)));
    if (candidates.length === 0) break;
    // 足すときはマスの少ない駅間、減らすときは多い駅間から、同じ数の中では乱数で選ぶ。
    const extreme = raising
      ? Math.min(...candidates.map((i) => counts[i]!))
      : Math.max(...candidates.map((i) => counts[i]!));
    const pool = candidates.filter((i) => counts[i] === extreme);
    const chosen = pickOne(rng, pool);
    counts[chosen]! += raising ? 1 : -1;
    sum += raising ? 1 : -1;
  }
  return counts;
}
