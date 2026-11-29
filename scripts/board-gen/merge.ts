import { gridPointKey, type GridPoint } from '../../src/board/grid';
import type { Link } from '../../src/board/types';
import type { WorkingBoardData } from '../../src/board/working';
import type { LinkInput, ManualSpec, StationInput } from './generate';
import { gridDistance } from './route';

/** 1つの地域の入力(地域のフォルダの stations.json・links.json・manual.json)。 */
export type RegionInput = { stations: StationInput[]; links: LinkInput[]; manual: ManualSpec };

/** 地域ごとに作って決めた盤面(地域のフォルダの board.json)と、その駅の一覧。 */
export type RegionBoard = { stations: StationInput[]; board: WorkingBoardData };

/** 盤面全体の入力: 駅の一覧と、土台の盤面(地域の盤面をつなげたもの)と、その上に足す線・指定。 */
export type MergedInput = RegionInput & {
  base: WorkingBoardData;
  /** ほかの地域のマスや接続と重なったので土台から外し、引き直す線にした駅間(地域の順)。 */
  rerouted: [string, string][];
};

/**
 * 地域ごとに作って決めた盤面をつなげて土台にし、盤面全体の入力にする(課題11)。own は盤面全体のフォルダの入力で、
 * 地域の境目をまたぐ線・航路など、土台の上に足すものを書く。地域ごとの線と手で書いた指定は、すでに土台の盤面に入っている。
 *
 * 地域ごとの盤面は別々に作ったので、境目で重なることがある。ほかの地域のマスや接続と重なる格子点を通る駅間は、
 * 土台から外し、その2駅を引き直す線として足す(rerouted)。
 *
 * 港の印(port)は、航路(own の seaRoutes)の端の駅にだけ付ける(地域ごとの盤面で今の盤面から引き継いだ印は使わない)。
 * カード売り場(cardShop)は cardShops の駅にだけ付ける。
 *
 * reroute は、盤面全体の指定(own の manual のマスの位置など)で経路を直すために、土台から外す駅間。
 * 両端の駅を含む鎖を外し、重なりと同じように引き直す線にする。
 */
export function mergeRegions(
  regions: RegionBoard[],
  own: RegionInput,
  cardShops: string[] = [],
  reroute: [string, string][] = [],
): MergedInput {
  const stations: StationInput[] = [];
  const ids = new Set<string>();
  for (const station of [...regions.flatMap((r) => r.stations), ...own.stations]) {
    if (ids.has(station.id)) throw new Error(`駅 ${station.id} が2つの地域にあります`);
    ids.add(station.id);
    stations.push(station);
  }
  const unknownShops = cardShops.filter((id) => !ids.has(id));
  if (unknownShops.length > 0) throw new Error(`カード売り場の駅 ${unknownShops.join('、')} は駅の一覧にありません`);

  const squareIds = new Set<string>();
  for (const square of regions.flatMap((r) => r.board.squares)) {
    if (squareIds.has(square.id)) throw new Error(`マス ${square.id} が2つの地域の盤面にあります`);
    squareIds.add(square.id);
  }

  const ports = new Set((own.manual.seaRoutes ?? []).flat().filter((end): end is string => typeof end === 'string'));
  const shops = new Set(cardShops);
  const marked = stations.map(({ port: _port, cardShop: _cardShop, ...station }) => ({
    ...station,
    ...(ports.has(station.id) ? { port: true as const } : {}),
    ...(shops.has(station.id) ? { cardShop: true as const } : {}),
  }));
  const occupied = new Map<string, Set<number>>();
  regions.forEach((r, k) => {
    for (const p of pointsOf(r.board)) occupied.set(p, (occupied.get(p) ?? new Set()).add(k));
  });
  const rerouted: [string, string][] = [];
  const unusedReroute = new Set(reroute.map(([a, b]) => `${a}–${b}`));
  const kept = regions.map((r, k) => {
    const removedSquares = new Set<string>();
    const removedLinks = new Set<Link>();
    for (const chain of chainsOf(r.board)) {
      const clash = chain.points.some((p) => [...(occupied.get(p) ?? [])].some((other) => other !== k));
      const asked = reroute.filter(([a, b]) => chain.ends.includes(a) && chain.ends.includes(b));
      asked.forEach(([a, b]) => unusedReroute.delete(`${a}–${b}`));
      if (!clash && asked.length === 0) continue;
      chain.squares.forEach((id) => removedSquares.add(id));
      chain.links.forEach((l) => removedLinks.add(l));
      rerouted.push(...chain.reroute);
    }
    return {
      ...r.board,
      squares: r.board.squares.filter((q) => !removedSquares.has(q.id)),
      links: r.board.links.filter((l) => !removedLinks.has(l)),
    };
  });
  if (unusedReroute.size > 0) throw new Error(`引き直す駅間 ${[...unusedReroute].join('、')} を含む鎖が地域の盤面にありません`);
  const base: WorkingBoardData = {
    startStationId: regions[0]?.board.startStationId ?? '',
    stations: kept.flatMap((b) => b.stations),
    squares: kept.flatMap((b) => b.squares),
    links: kept.flatMap((b) => b.links),
  };
  const links = [...rerouted.map(([a, b]) => ({ a, b })), ...own.links];
  return { stations: marked, links, manual: own.manual, base, rerouted };
}

/** 盤面のマスと、接続の途中の格子点。 */
function pointsOf(board: WorkingBoardData): string[] {
  const at = pointTable(board);
  const points = [...board.stations, ...board.squares].map(gridPointKey);
  for (const { a, b } of board.links) points.push(...between(at.get(a)!, at.get(b)!).map(gridPointKey));
  return points;
}

const pointTable = (board: WorkingBoardData) =>
  new Map<string, GridPoint>([...board.stations, ...board.squares].map((s) => [s.id, { col: s.col, row: s.row }]));

/** 縦か横の直線の上で、両端を除く格子点。 */
function between(p: GridPoint, q: GridPoint): GridPoint[] {
  const points: GridPoint[] = [];
  const dc = Math.sign(q.col - p.col);
  const dr = Math.sign(q.row - p.row);
  for (let c = p.col + dc, r = p.row + dr; c !== q.col || r !== q.row; c += dc, r += dr) points.push({ col: c, row: r });
  return points;
}

/**
 * 盤面を、駅どうしを結ぶ鎖(駅間)に分ける。points は鎖のマスと接続の途中の格子点(両端の駅を除く)。
 * 地域の盤面の駅以外のマスで分岐する所(3本以上の接続があるマス)は、作業用の盤面を作り直さずに外せないので、
 * そこを通る鎖は分けずに、分岐のマスでつながった鎖ごと1つにする。reroute は、鎖を外したときに引き直す線:
 * 鎖の端の駅どうしを、縦横の距離の合計が最も短くなるようにつなぐ組(駅の数 − 1 本)。
 */
function chainsOf(
  board: WorkingBoardData,
): { ends: string[]; reroute: [string, string][]; squares: string[]; links: Link[]; points: string[] }[] {
  const at = pointTable(board);
  const stations = new Set(board.stations.map((s) => s.id));
  const incident = new Map<string, Link[]>();
  for (const l of board.links) for (const id of [l.a, l.b]) incident.set(id, [...(incident.get(id) ?? []), l]);
  const seen = new Set<Link>();
  const chains = [];
  for (const start of board.links) {
    if (seen.has(start)) continue;
    // start から、駅に着くまで(駅でないマスはすべて)たどる。
    const links: Link[] = [];
    const squares = new Set<string>();
    const ends: string[] = [];
    const stack = [start];
    seen.add(start);
    while (stack.length > 0) {
      const link = stack.pop()!;
      links.push(link);
      for (const id of [link.a, link.b]) {
        if (stations.has(id)) {
          if (!ends.includes(id)) ends.push(id);
          continue;
        }
        squares.add(id);
        for (const next of incident.get(id) ?? []) {
          if (seen.has(next)) continue;
          seen.add(next);
          stack.push(next);
        }
      }
    }
    const points = [
      ...[...squares].map((id) => gridPointKey(at.get(id)!)),
      ...links.flatMap((l) => between(at.get(l.a)!, at.get(l.b)!).map(gridPointKey)),
    ];
    chains.push({ ends, reroute: spanningPairs(ends, at), squares: [...squares], links, points });
  }
  return chains;
}

/** 駅どうしを、縦横の距離の合計が最も短くなるようにつなぐ組(最小全域木。駅の ID の順の組を、見つけた順に並べる)。 */
function spanningPairs(ids: string[], at: Map<string, GridPoint>): [string, string][] {
  const distance = (x: string, y: string) => gridDistance(at.get(x)!, at.get(y)!);
  const inTree = new Set(ids.slice(0, 1));
  const pairs: [string, string][] = [];
  while (inTree.size < ids.length) {
    let best: [string, string, number] | undefined;
    for (const x of inTree) {
      for (const y of ids) {
        if (inTree.has(y)) continue;
        const d = distance(x, y);
        if (!best || d < best[2]) best = [x, y, d];
      }
    }
    const [x, y] = best!;
    inTree.add(y);
    pairs.push(x < y ? [x, y] : [y, x]);
  }
  return pairs;
}
