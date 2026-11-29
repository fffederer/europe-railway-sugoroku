import type { ColorKey } from '../../src/board/design-metrics';
import { gridPointKey as pointKey, gridPositionOf, isNearLand, MAX_STATION_SHIFT, type GridPoint } from '../../src/board/grid';
import type { Link } from '../../src/board/types';
import type { WorkingBoardData, WorkingPlainSquare, WorkingStation } from '../../src/board/working';
import { colorSections } from './colors';
import { placeStations, type StationIssue } from './place-stations';
import { chooseSeaSquares, chooseSquares, findRoute, findSeaRoute, gridDistance, maxRouteSteps, MAX_GAP, SEA_MAX_GAP, squareRange } from './route';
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
  /**
   * 航路(港の駅どうし)。海を通る経路で引き、接続1本を路線より長く(SEA_MAX_GAP 格子まで)とる特別な道。
   * 路線をすべて引いたあとに引く。マスの位置(squares)で航路のマスを指定してもよい(海にあってもよい)。
   * 端に格子点を書くと、航路の分岐になる: その格子点の、ほかの航路(港の駅どうし)のマスの位置で指定したマスから引く
   * (港の駅の4方向がふさがっているときや、航路どうしが交わるとき)。分岐の航路のマスは自動で決める。
   */
  seaRoutes?: [BranchEnd, BranchEnd][];
  /** 駅間に置くマスの格子点。つながったマスどうしは同じ列か同じ行にし、曲がる所にはマスを置く。 */
  squares?: Record<string, PointText[]>;
  /** 駅間に置くマスの色。数は、その駅間のマスの数と同じにする。 */
  colors?: Record<string, ColorKey[]>;
  /**
   * 駅以外のマスで分岐する線(駅とマス、マスとマス)。端のマスは、作り直しても同じ格子点に置かれるよう、
   * マスの位置(squares)で指定したマスにする。線の上のマスの数と位置・色は、ほかの駅間と同じように決める。
   */
  branchLinks?: [BranchEnd, BranchEnd][];
  /**
   * 海峡を鉄道のトンネルや橋で渡るマス(crossing)の格子点。マスの位置(squares)で指定したマスにする。
   * 海にあってもよく、海にあることを報告しない。
   */
  crossings?: PointText[];
};

export type GenerateInput = {
  startStationId: string;
  stations: StationInput[];
  links: LinkInput[];
  manual?: ManualSpec;
  seed: number;
  /**
   * 土台の盤面(盤面全体を作るときの、地域ごとに作って決めた盤面をつなげたもの)。駅の格子点・マス・接続をそのまま残し、
   * その上に links・航路を足す。足す線は土台のマスや接続と重ならず、土台の経路をたどって最小の格子数で着ける線は引かない。
   * 駅の情報(港の印・カード売り場など)は stations のものを使う。
   */
  base?: WorkingBoardData;
};

/** つなげなかった線。noRoute はほかのマスや経路、海に阻まれた線、unknownStation は駅の一覧にない駅を含む線。 */
/**
 * 分岐させた線。steps は a の駅から網をたどって分岐の点を通り b の駅に着く格子数、distance は2駅の縦横の距離
 * (steps が distance より長ければ、最小の格子数ではつながっていない)。
 */
export type BranchedLink = { a: string; b: string; at: GridPoint; atStation?: string; steps: number; distance: number };

export type UnroutedLink = { a: string; b: string; reason: 'noRoute' | 'unknownStation' };

export type GenerationReport = {
  /** 実際の位置から1格子以内に置けなかった駅(仕様の「利用者に判断を仰ぐ項目」4)。 */
  stationIssues: StationIssue[];
  unroutedLinks: UnroutedLink[];
  /** 線が5本以上ある駅。格子では1駅から縦横の4本までしか線を出せないので、どれかはつなげない。 */
  crowdedStations: { id: string; links: number }[];
  /** 経路の上で最少でも6マス以上になる駅間(特別な道でないのに長い区間になる)。squares はその駅間のマスの数。 */
  longLinks: { a: string; b: string; squares: number }[];
  /**
   * ほかの駅を経由して、最小の格子数(縦横の距離)で着けるので引かなかった線。盤面の上では直接つながっているとみなす
   * (設計ルール9章)。
   */
  satisfiedLinks: { a: string; b: string }[];
  /**
   * 駅から引けず(4方向が埋まっている・出口がふさがれている)、a の駅から網をたどって着ける点(at)から分岐させた線。
   * at は、網の途中のほかの駅(atStation)か、ほかの線の上の分岐のマス。
   */
  branchedLinks: BranchedLink[];
  /** 引いたが、最小の格子数より長い経路になった線(steps は経路の格子数、distance は縦横の距離)。 */
  detourLinks: { a: string; b: string; steps: number; distance: number }[];
  /** 手で書いた指定のうち、使えなかったもの・設計ルールや検証に合わないもの(合わないものは指定どおりに置く)。 */
  manualIssues: string[];
  /** 引いた航路と、そのマスの数・経路の格子数・途中で通った陸の格子点の数。 */
  seaRoutes: { a: string; b: string; squares: number; steps: number; landPoints: number }[];
  /** 駅以外のマスの数の目標(駅マスが全体の約4割になる数)と、置いた数。 */
  colorSquares: { target: number; placed: number };
};

/** 全マスのうち駅マスの割合の目標(設計ルール1章)。 */
const STATION_SHARE = 0.4;

/**
 * 区間の長さの上限。6マス以上の区間は特別な道だけ(設計ルール3章)。
 * 生成では、色マスの分岐で区切られる区間を分けず、線(駅間か、分岐のマスと駅の間)をそのまま区間として扱う。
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

/**
 * 駅間: 駅の ID の順の2駅と、経路(1格子ずつの格子点の並び)、置くマスの数の範囲。
 * 色マスから分岐する線は、a を分岐のマスの格子点("@col,row")にし、マスの ID が決まってから、そのマスにつなぐ。
 */
type RoutedLink = {
  a: string;
  b: string;
  path: GridPoint[];
  /** 必ずマスを置く格子点(ほかの線が分岐するマス)。 */
  required?: GridPoint[];
  /** 航路(特別な道)。マスの数と位置は、航路の経路から決まる(fixedSquares)。 */
  sea?: true;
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
 *    すでに引いた経路で、ほかの駅を経由して最小の格子数で着ける線は引かない。駅から引けない線は、ほかの線の上の
 *    駅以外のマスから分岐させる(routeAll)。
 * 3. 駅間ごとのマスの数を、区間の長さの出やすさで引き、駅マスが全体の約4割になるように増減する。
 *    実際の距離には比例させず、経路の長さと地形(陸の格子点)で置ける範囲に収める。
 * 4. 色を設計ルール4-6の手順で置く(colors.ts)。色マスから分岐する線も、端から端までを1つの区間として扱う
 *    (分岐の端のマスで区切られる区間は、ここでは分けない。区間ごとの数値は検査の報告で見る)。
 * 乱数は input.seed から作るので、同じ入力と種からは同じ盤面ができる。
 */
export function generateBoard(
  input: GenerateInput,
  isLandUncached: (point: GridPoint) => boolean,
): { data: WorkingBoardData; report: GenerationReport } {
  // 陸の判定(地図の多角形との包含判定)は重いので、格子点ごとに覚えておく。
  const landAt = new Map<string, boolean>();
  const isLand = (point: GridPoint): boolean => {
    const key = pointKey(point);
    let land = landAt.get(key);
    if (land === undefined) {
      land = isLandUncached(point);
      landAt.set(key, land);
    }
    return land;
  };
  const manual = input.manual ?? {};
  const manualIssues: string[] = [];
  const stationIds = new Set(input.stations.map((s) => s.id));
  const knownStation = (id: string, where: string) => {
    if (stationIds.has(id)) return true;
    manualIssues.push(`${where}: 駅 ${id} は駅の一覧にありません`);
    return false;
  };

  // 1. 駅の配置(土台の駅は、土台の格子点に置く)
  const base = input.base ?? { startStationId: input.startStationId, stations: [], squares: [], links: [] };
  const fixedPositions: Record<string, GridPoint> = {};
  for (const s of base.stations) fixedPositions[s.id] = { col: s.col, row: s.row };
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
  const seaPairs = new Map<string, [string, string]>();
  const seaBranches: [BranchEnd, BranchEnd][] = [];
  for (const [a, b] of manual.seaRoutes ?? []) {
    const known = [a, b].every((end) => typeof end !== 'string' || knownStation(end, '航路'));
    if (!known) continue;
    if (typeof a === 'string' && typeof b === 'string') seaPairs.set(pairKey(a, b), orderedPair(a, b));
    else seaBranches.push([a, b]);
  }
  for (const [where, table] of [
    ['マスの位置', manual.squares],
    ['色', manual.colors],
  ] as const) {
    for (const key of Object.keys(table ?? {})) {
      const [a = '', b = ''] = key.split('|');
      if (!pairs.has(pairKey(a, b)) && !seaPairs.has(pairKey(a, b))) {
        manualIssues.push(`${where}: ${key} は駅のつながりにも航路にもありません`);
      }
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

  // 2. 経路(土台のマスと接続の通る格子点は使えない)
  const stationAt = new Set([...placement.points.values()].map(pointKey));
  const used = new Set(stationAt);
  const basePaths = basePathsOf(base);
  for (const path of basePaths) for (const p of path) used.add(pointKey(p));
  for (const q of base.squares) used.add(pointKey(q));
  const routed: RoutedLink[] = [];
  const toRoute: [string, string][] = [];
  const crossingAt = new Set((manual.crossings ?? []).map((p) => pointKey(toPoint(p))));
  for (const [a, b] of links) {
    if (seaPairs.has(pairKey(a, b))) continue;
    const fixed = manualFor(manual.squares, a, b);
    const path = fixed && manualPath(placement.points.get(a)!, fixed.map(toPoint), placement.points.get(b)!, used);
    if (fixed && !path) manualIssues.push(`マスの位置: ${a}|${b} のマスは、縦横の線でつなげないか、ほかのマスや経路と重なります`);
    if (!path) {
      toRoute.push([a, b]);
      continue;
    }
    for (const p of path.slice(1, -1)) used.add(pointKey(p));
    manualIssues.push(...squaresIssues(`${a}|${b}`, path, fixed!.map(toPoint), (p) => isLand(p) || crossingAt.has(pointKey(p))));
    const n = fixed!.length;
    routed.push({ a, b, path, fixedSquares: fixed!.map(toPoint), min: n, max: n });
  }

  // 駅以外のマスで分岐する線。端のマスは、マスの位置で指定したマス(ID は駅間の ID と、駅から何番目か)。
  const ends = new Map(placement.points);
  const pinnedSquareAt = new Map<string, string>();
  for (const link of routed) {
    link.fixedSquares!.forEach((p, k) => pinnedSquareAt.set(pointKey(p), `${link.a}.${link.b}.${k + 1}`));
  }
  for (const key of crossingAt) {
    if (!pinnedSquareAt.has(key)) manualIssues.push(`海峡を渡るマス: (${key.replace(',', ', ')}) に、マスの位置で指定したマスがありません`);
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
  for (const ends of [...links, ...branches, ...seaPairs.values(), ...seaBranches]) {
    for (const id of ends) if (typeof id === 'string') linkCount.set(id, (linkCount.get(id) ?? 0) + 1);
  }
  const crowdedStations = input.stations
    .filter((s) => (linkCount.get(s.id) ?? 0) > MAX_LINKS_PER_STATION)
    .map((s) => ({ id: s.id, links: linkCount.get(s.id)! }));

  const auto = routeAll(
    toRoute.map((link) => ({ link, kind: branches.includes(link) ? ('branch' as const) : ('link' as const) })),
    ends,
    used,
    isLand,
    createRng(input.seed),
    routed,
    stationIds,
    basePaths,
    new Map(base.squares.map((q) => [pointKey(q), q.id])),
  );
  routed.push(...auto.routed);
  unroutedLinks.push(...auto.failed.map(([a, b]) => ({ a, b, reason: 'noRoute' as const })));

  // 航路: 路線をすべて引いたあと、空いた格子点を通って引く。
  const taken = new Set(used);
  for (const link of routed) for (const p of link.path.slice(1, -1)) taken.add(pointKey(p));
  const sea = routeSeaLinks([...seaPairs.values()], seaBranches, placement.points, taken, isLand, manual, createRng(input.seed + 3));
  manualIssues.push(...sea.issues);
  routed.push(...sea.routed);
  unroutedLinks.push(...sea.failed.map(([a, b]) => ({ a, b, reason: 'noRoute' as const })));
  const endLabel = (id: string) => (id.startsWith('@') ? `(${id.slice(1).replace(',', ', ')}) のマス` : id);
  const seaRoutes: GenerationReport['seaRoutes'] = sea.routed.map((l) => ({
    a: endLabel(l.a),
    b: endLabel(l.b),
    squares: l.fixedSquares!.length,
    steps: l.path.length - 1,
    landPoints: l.path.slice(1, -1).filter(isLand).length,
  }));
  routed.sort((x, y) => (pairKey(x.a, x.b) < pairKey(y.a, y.b) ? -1 : 1));
  const detourLinks = routed.flatMap((l) => {
    if (l.fixedSquares || !stationIds.has(l.a) || !stationIds.has(l.b)) return [];
    const steps = l.path.length - 1;
    const distance = gridDistance(l.path[0]!, l.path[steps]!);
    return steps > distance ? [{ a: l.a, b: l.b, steps, distance }] : [];
  });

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
  const target = Math.max(0, Math.round((input.stations.length * (1 - STATION_SHARE)) / STATION_SHARE) - base.squares.length);
  const counts = allocateCounts(routed, target, createRng(input.seed + 1));

  // 4. 色
  const colors = colorSections(
    counts,
    createRng(input.seed + 2),
    routed.map((l) => l.fixedColors),
  );

  const stations: WorkingStation[] = input.stations.map((s) => ({ ...s, ...placement.points.get(s.id)! }));
  const squares: WorkingPlainSquare[] = [...base.squares];
  const boardLinks: Link[] = [...base.links];
  const chosen = routed.map((link, i) => link.fixedSquares ?? chooseSquares(link.path, isLand, counts[i]!, requiredIndexes(link)));
  // 色マスから分岐する線は、分岐のマスの ID が決まってからつなぐので、端の ID が分かった線から順に書き出す。
  const squareIdAt = new Map<string, string>(base.squares.map((q) => [pointKey(q), q.id]));
  const endId = (id: string) => (id.startsWith('@') ? squareIdAt.get(id.slice(1)) : id);
  for (let pending = routed.map((_, i) => i); pending.length > 0; ) {
    const waiting = pending.filter((i) => {
      const link = routed[i]!;
      const a = endId(link.a);
      const b = endId(link.b);
      if (a === undefined || b === undefined) return true;
      const ids = chosen[i]!.map((_, k) => `${a}.${b}.${k + 1}`);
      chosen[i]!.forEach((p, k) => {
        squareIdAt.set(pointKey(p), ids[k]!);
        const crossing = link.fixedSquares && crossingAt.has(pointKey(p)) ? { crossing: true as const } : {};
        squares.push({ id: ids[k]!, kind: colors[i]![k]!, ...p, ...crossing });
      });
      const chainIds = [a, ...ids, b];
      const sea = link.sea ? { sea: true as const } : {};
      for (let k = 1; k < chainIds.length; k++) boardLinks.push({ a: chainIds[k - 1]!, b: chainIds[k]!, ...sea });
      return false;
    });
    if (waiting.length === pending.length) throw new Error('分岐の端のマスが、ほかの線の上にありません');
    pending = waiting;
  }

  return {
    data: { startStationId: input.startStationId, stations, squares, links: boardLinks },
    report: {
      stationIssues: placement.issues,
      unroutedLinks,
      crowdedStations,
      satisfiedLinks: auto.satisfied.map(([a, b]) => ({ a, b })),
      branchedLinks: auto.branched,
      detourLinks,
      longLinks: routed.flatMap((l, i) => (!l.sea && counts[i]! > MAX_SECTION ? [{ a: l.a, b: l.b, squares: counts[i]! }] : [])),
      manualIssues,
      seaRoutes,
      colorSquares: { target, placed: squares.length - base.squares.length },
    },
  };
}

/** 航路を引く順を変えて試す回数。 */
const SEA_ROUTING_ATTEMPTS = 20;

/**
 * 航路を引く。最初は短い航路から順に引き、つなげない航路があれば、前の回につなげなかった航路を先にする順と、
 * 乱数で混ぜた順を交互に試して、つなげない航路が最も少なく、同じなら経路の合計が最も短い結果を使う。
 * 手で書いたマスの位置(squares)がある航路は、その位置で引く(引けなければ自動で引く)。
 * 航路の分岐(branches)は、毎回、港の駅どうしの航路のあとに短い順に引く。格子点の端は、引けた航路の手で書いたマスにし、
 * 線の端を "@col,row" にする(マスの ID が決まってから、そのマスにつなぐ)。
 */
function routeSeaLinks(
  links: [string, string][],
  branches: [BranchEnd, BranchEnd][],
  points: Map<string, GridPoint>,
  taken: ReadonlySet<string>,
  isLand: (point: GridPoint) => boolean,
  manual: ManualSpec,
  rng: Rng,
): { routed: RoutedLink[]; failed: [string, string][]; issues: string[] } {
  const distance = ([a, b]: [string, string]) => gridDistance(points.get(a)!, points.get(b)!);
  const byDistance = [...links].sort((x, y) => distance(x) - distance(y) || pairKey(...x).localeCompare(pairKey(...y)));
  let best: { routed: RoutedLink[]; failed: [string, string][]; issues: string[]; length: number } | undefined;
  let order = byDistance;
  for (let attempt = 0; attempt < SEA_ROUTING_ATTEMPTS; attempt++) {
    const free = new Set(taken);
    const result = { routed: [] as RoutedLink[], failed: [] as [string, string][], issues: [] as string[], length: 0 };
    for (const [a, b] of order) {
      const from = points.get(a)!;
      const to = points.get(b)!;
      const fixed = manualFor(manual.squares, a, b);
      let path = fixed && manualPath(from, fixed.map(toPoint), to, free);
      if (fixed && !path) result.issues.push(`マスの位置: ${a}|${b} のマスは、縦横の線でつなげないか、ほかのマスや経路と重なります`);
      if (fixed && path) result.issues.push(...gapIssues(`${a}|${b}`, path, fixed.map(toPoint), SEA_MAX_GAP));
      const squares = fixed && path ? fixed.map(toPoint) : undefined;
      if (!path) path = findSeaRoute(from, to, (p) => !free.has(pointKey(p)), isLand);
      if (!path) {
        result.failed.push([a, b]);
        continue;
      }
      for (const p of path.slice(1, -1)) free.add(pointKey(p));
      const fixedSquares = squares ?? chooseSeaSquares(path, isLand);
      result.routed.push({ a, b, path, sea: true, fixedSquares, min: fixedSquares.length, max: fixedSquares.length });
      result.length += path.length;
    }
    // 航路の分岐: 端の格子点は、引けた航路の手で書いたマス。
    const pinned = new Set(
      result.routed.filter((l) => manualFor(manual.squares, l.a, l.b)).flatMap((l) => l.fixedSquares!.map(pointKey)),
    );
    const endOf = (end: BranchEnd): { id: string; point: GridPoint } | undefined => {
      if (typeof end === 'string') return { id: end, point: points.get(end)! };
      const point = toPoint(end);
      if (pinned.has(pointKey(point))) return { id: `@${pointKey(point)}`, point };
      result.issues.push(`航路の分岐: (${end[0]}, ${end[1]}) に、航路の手で書いたマスがありません`);
      return undefined;
    };
    const resolved = branches.flatMap(([x, y]) => {
      const a = endOf(typeof x === 'string' ? y : x);
      const b = endOf(typeof x === 'string' ? x : y);
      return a && b ? [[a, b] as const] : [];
    });
    resolved.sort(([a1, b1], [a2, b2]) => gridDistance(a1.point, b1.point) - gridDistance(a2.point, b2.point));
    for (const [a, b] of resolved) {
      const path = findSeaRoute(a.point, b.point, (p) => !free.has(pointKey(p)), isLand);
      if (!path) {
        result.failed.push([a.id, b.id]);
        continue;
      }
      for (const p of path.slice(1, -1)) free.add(pointKey(p));
      const fixedSquares = chooseSeaSquares(path, isLand);
      result.routed.push({ a: a.id, b: b.id, path, sea: true, fixedSquares, min: fixedSquares.length, max: fixedSquares.length });
      result.length += path.length;
    }
    if (!best || result.failed.length < best.failed.length || (result.failed.length === best.failed.length && result.length < best.length)) {
      best = result;
    }
    if (best.failed.length === 0) break;
    const failed = new Set(result.failed.map((l) => pairKey(...l)));
    order =
      attempt % 2 === 0
        ? [...order.filter((l) => failed.has(pairKey(...l))), ...order.filter((l) => !failed.has(pairKey(...l)))]
        : byDistance.map((l) => ({ l, w: rng() })).sort((x, y) => x.w - y.w).map((x) => x.l);
  }
  return { routed: best?.routed ?? [], failed: [...(best?.failed ?? [])].sort(), issues: best?.issues ?? [] };
}

/** 土台の盤面の接続を、1格子ずつの格子点の並び(両端のマスを含む)にしたもの。 */
function basePathsOf(base: WorkingBoardData): GridPoint[][] {
  const at = new Map<string, GridPoint>([...base.stations, ...base.squares].map((s) => [s.id, { col: s.col, row: s.row }]));
  return base.links.map(({ a, b }) => {
    const p = at.get(a);
    const q = at.get(b);
    if (!p || !q) throw new Error(`土台の盤面の接続 ${a}–${b} の端のマスがありません`);
    const path = [p];
    const dc = Math.sign(q.col - p.col);
    const dr = Math.sign(q.row - p.row);
    for (let c = p.col + dc, r = p.row + dr; c !== q.col || r !== q.row; c += dc, r += dr) path.push({ col: c, row: r });
    path.push(q);
    return path;
  });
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
    if (!station.island && !isNearLand(point, isLand)) {
      issues.push(`${where} は海にある(陸と海の境界付近でもない。小さな島の駅なら island を付ける)`);
    }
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
  return [...issues, ...gapIssues(key, path, squares, MAX_GAP)];
}

/** 手で書いたマスの位置のうち、接続が limit 格子より長い所。 */
function gapIssues(key: string, path: GridPoint[], squares: GridPoint[], limit: number): string[] {
  const issues: string[] = [];
  const stops = [path[0]!, ...squares, path[path.length - 1]!];
  for (let i = 1; i < stops.length; i++) {
    const length = gridDistance(stops[i - 1]!, stops[i]!);
    if (length > limit) issues.push(`マスの位置: ${key} の接続 ${length} 格子は、上限の ${limit} 格子より長い`);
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

/** 引く線: 駅どうしの線(link)か、手で書いた分岐の線(branch)。 */
type RouteRequest = { link: [string, string]; kind: 'link' | 'branch' };

/** 色マスから分岐させるとき、試す分岐の点の数の上限(近い順)。 */
const BRANCH_TRIES = 16;

/** 引いた経路の網。格子点("col,row")どうしの、1格子ずつのつながり。経路は駅と分岐のマスでだけ出会う。 */
class RouteNetwork {
  private readonly next = new Map<string, string[]>();

  add(path: GridPoint[]): void {
    for (let i = 1; i < path.length; i++) {
      const a = pointKey(path[i - 1]!);
      const b = pointKey(path[i]!);
      this.next.set(a, [...(this.next.get(a) ?? []), b]);
      this.next.set(b, [...(this.next.get(b) ?? []), a]);
    }
  }

  /** from から網をたどって limit 格子以内で着ける格子点と、その格子数。 */
  distancesFrom(from: GridPoint, limit: number): Map<string, number> {
    const start = pointKey(from);
    const dist = new Map([[start, 0]]);
    for (let queue = [start]; queue.length > 0; ) {
      const following: string[] = [];
      for (const key of queue) {
        const d = dist.get(key)!;
        if (d >= limit) continue;
        for (const n of this.next.get(key) ?? []) {
          if (dist.has(n)) continue;
          dist.set(n, d + 1);
          following.push(n);
        }
      }
      queue = following;
    }
    return dist;
  }
}

const pointOfKey = (key: string): GridPoint => {
  const [col, row] = key.split(',').map(Number);
  return { col: col!, row: row! };
};

/** 経路の上の、必ずマスを置く格子点の番号。 */
function requiredIndexes(link: RoutedLink): number[] {
  return (link.required ?? []).map((p) => link.path.findIndex((q) => q.col === p.col && q.row === p.row));
}

type RoutingResult = {
  routed: RoutedLink[];
  failed: [string, string][];
  satisfied: [string, string][];
  branched: BranchedLink[];
};

/**
 * 線を、引く順を変えながら ROUTING_ATTEMPTS 回引いてみて、つなげない線が最も少なく、同じ数なら色マスの分岐が少なく、
 * それも同じなら、つなげない線がなるべく長い線(短い線を残す)で、経路の合計が最も短い結果を返す。
 * 最初は短い線から順に引く。2回目からは長さに乱数を掛けた順にし、1回おきに、前の回につなげなかった線を先に引く
 * (毎回先に引くと、長い線が優先されて短い線がつなげなくなる)。同じ長さの経路のうちどれを選ぶかも、回ごとの揺らぎで変える。
 *
 * 駅どうしの線は、次の順で扱う(設計ルール5-6・9章)。
 * 1. すでに引いた経路(fixedRoutes を含む)をたどって、縦横の距離ちょうどの格子数で着けるなら、ほかの駅を経由して
 *    直接つながっているとみなし、引かない(satisfied)。
 * 2. 駅から駅へ引く。
 * 3. 引けなければ、片方の駅から経路をたどって着ける点から分岐させる(branched)。点は、網の途中のほかの駅か、
 *    ほかの線の上の駅以外の陸の格子点(分岐のマス。元の線のマスを必ず置く)。分岐の点までの格子数と、そこからの経路の
 *    格子数の合計は、遠回りの上限まで。合計の短い点から試し、同じ長さなら駅を先に試す(駅で分岐させる。設計ルール5-6)。
 */
function routeAll(
  requests: RouteRequest[],
  points: Map<string, GridPoint>,
  used: Set<string>,
  isLand: (point: GridPoint) => boolean,
  rng: Rng,
  fixedRoutes: RoutedLink[],
  stationIds: ReadonlySet<string>,
  basePaths: GridPoint[][] = [],
  baseSquareAt: ReadonlyMap<string, string> = new Map(),
): RoutingResult {
  const linkDistance = ([a, b]: [string, string]) => gridDistance(points.get(a)!, points.get(b)!);
  const endKeys = new Set([...points.values()].map(pointKey));
  const stationAt = new Map([...points].filter(([id]) => stationIds.has(id)).map(([id, p]) => [pointKey(p), id]));
  let best: (RoutingResult & { failedDistance: number; length: number }) | undefined;
  let lastFailed = new Set<string>();
  for (let attempt = 0; attempt < ROUTING_ATTEMPTS; attempt++) {
    const first = attempt === 0;
    const order = requests
      .map((request) => ({
        request,
        weight:
          (attempt % 2 === 1 && lastFailed.has(pairKey(...request.link)) ? 0 : 1000) +
          linkDistance(request.link) * (first ? 1 : 0.5 + rng()),
      }))
      .sort((x, y) => x.weight - y.weight)
      .map((x) => x.request);
    const salt = Math.floor(rng() * 0x7fffffff);
    const jitter = first ? undefined : (p: GridPoint) => hashUnit(p.col, p.row, salt);
    const taken = new Set(used);
    const isFree = (p: GridPoint) => !taken.has(pointKey(p));
    const network = new RouteNetwork();
    for (const route of fixedRoutes) network.add(route.path);
    for (const path of basePaths) network.add(path);
    /** 分岐の点にできる格子点(自動で引いた線の途中の格子点)と、その線。 */
    const hostAt = new Map<string, RoutedLink>();
    const result: RoutingResult = { routed: [], failed: [], satisfied: [], branched: [] };
    let length = 0;
    const accept = (link: RoutedLink) => {
      for (const p of link.path.slice(1, -1)) {
        taken.add(pointKey(p));
        hostAt.set(pointKey(p), link);
      }
      network.add(link.path);
      length += link.path.length;
      result.routed.push(link);
    };
    const routeOf = (a: string, b: string, path: GridPoint[]): RoutedLink => ({ a, b, path, ...squareRange(path, isLand) });

    /** from の駅から網をたどって着ける点(ほかの駅か、分岐のマスにできる点)から、to の駅へ分岐させる。 */
    const branchFrom = (from: string, to: string): boolean => {
      const target = points.get(to)!;
      const distance = gridDistance(points.get(from)!, target);
      const limit = maxRouteSteps(distance);
      const isCandidate = (key: string) => {
        const station = stationAt.get(key);
        if (station !== undefined) return station !== from && station !== to;
        if (baseSquareAt.has(key)) return isLand(pointOfKey(key));
        const host = hostAt.get(key);
        return (
          host !== undefined && !endKeys.has(key) && isLand(pointOfKey(key)) && !(host.required ?? []).some((q) => pointKey(q) === key)
        );
      };
      const candidates = [...network.distancesFrom(points.get(from)!, limit)]
        .filter(([key]) => isCandidate(key))
        .map(([key, d]) => ({ key, d, total: d + gridDistance(pointOfKey(key), target), station: stationAt.get(key) }))
        .filter((c) => c.total <= limit)
        .sort(
          (x, y) =>
            x.total - y.total ||
            Number(x.station === undefined) - Number(y.station === undefined) ||
            x.d - y.d ||
            (x.key < y.key ? -1 : 1),
        )
        .slice(0, BRANCH_TRIES);
      for (const { key, d, station } of candidates) {
        const at = pointOfKey(key);
        const path = findRoute(at, target, isFree, isLand, jitter);
        if (!path || d + path.length - 1 > limit) continue;
        // 網をたどっても同じ長さ以内で着けるなら、分岐させても近くならない(同じつながりを二重に引くことになる)。
        if (network.distancesFrom(at, path.length - 1).has(pointKey(target))) continue;
        const branched = { a: from, b: to, at, steps: d + path.length - 1, distance };
        if (station !== undefined) {
          accept(routeOf(station, to, path));
          result.branched.push({ ...branched, atStation: station });
          return true;
        }
        if (baseSquareAt.has(key)) {
          // 土台のマスは、そのまま分岐のマスにする(土台の線は変えない)。
          accept(routeOf(`@${key}`, to, path));
          result.branched.push(branched);
          return true;
        }
        const host = hostAt.get(key)!;
        const required = [...(host.required ?? []), at];
        let range: { min: number; max: number };
        try {
          range = squareRange(host.path, isLand, requiredIndexes({ ...host, required }));
        } catch {
          continue;
        }
        Object.assign(host, { required, ...range });
        accept(routeOf(`@${key}`, to, path));
        result.branched.push(branched);
        return true;
      }
      return false;
    };

    for (const { link, kind } of order) {
      const [a, b] = link;
      const from = points.get(a)!;
      const to = points.get(b)!;
      if (kind === 'link') {
        const d = gridDistance(from, to);
        if ((network.distancesFrom(from, d).get(pointKey(to)) ?? Infinity) <= d) {
          result.satisfied.push(link);
          continue;
        }
      }
      const path = findRoute(from, to, isFree, isLand, jitter);
      if (path) accept(routeOf(a, b, path));
      else if (kind !== 'link' || !(branchFrom(a, b) || branchFrom(b, a))) result.failed.push(link);
    }

    const failedDistance = result.failed.reduce((sum, link) => sum + linkDistance(link), 0);
    const squareBranches = (r: RoutingResult) => r.branched.filter((l) => l.atStation === undefined).length;
    const better =
      !best ||
      result.failed.length < best.failed.length ||
      (result.failed.length === best.failed.length &&
        (squareBranches(result) < squareBranches(best) ||
          (squareBranches(result) === squareBranches(best) &&
            (failedDistance > best.failedDistance || (failedDistance === best.failedDistance && length < best.length)))));
    if (better) best = { ...result, failedDistance, length };
    if (result.failed.length === 0 && squareBranches(result) === 0 && first) break;
    lastFailed = new Set(result.failed.map((link) => pairKey(...link)));
  }
  return {
    routed: best?.routed ?? [],
    failed: [...(best?.failed ?? [])].sort(),
    satisfied: [...(best?.satisfied ?? [])].sort(),
    branched: best?.branched ?? [],
  };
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
