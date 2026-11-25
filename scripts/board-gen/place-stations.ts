import { gridPointKey as keyOf, gridPositionOf, isNearLand, MAX_STATION_SHIFT, type GridPoint } from '../../src/board/grid';

/** 駅を置くのに要る、駅の情報。 */
export type PlacedStationInput = { id: string; lat: number; lon: number; island?: true };

/**
 * 陸に置けなかった駅や、実際の位置から1格子以内に置けなかった駅(仕様の「利用者に判断を仰ぐ項目」4。1つずつ判断する)。
 * coast は1格子以内に陸の格子点がなく、陸と海の境界付近の海の格子点に置いた駅。
 * noLand は1格子以内に陸の格子点も境界付近の格子点もない駅、overlap は1格子以内の陸の格子点がほかの駅で埋まっている駅。
 * point は、置いた格子点(coast 以外は、代わりに置いた近くの空いた陸)。
 */
export type StationIssue = { id: string; reason: 'coast' | 'noLand' | 'overlap'; point: GridPoint };

export type StationPlacement = { points: Map<string, GridPoint>; issues: StationIssue[] };

/** 1格子以内に置けなかった駅を、代わりに探す範囲(格子)。 */
const FALLBACK_RADIUS = 6;

/**
 * 駅を格子点に置く。駅は、実際の位置から縦・横それぞれ1格子以内の陸の格子点に置き(小さな島の駅は海でもよい)、
 * 2つの駅を同じ格子点に置かない。取り合いになる駅どうしは、置ける駅の数が最も多く、
 * そのうえで実際の位置からのずれ(距離の2乗)の合計が最も小さくなるように分ける。
 * 手で書いた位置(fixed)の駅は、その格子点に置く。
 * 1格子以内に置けない駅は、近くの空いた陸の格子点に置いて、issues で報告する。
 */
export function placeStations(
  stations: PlacedStationInput[],
  isLand: (point: GridPoint) => boolean,
  fixed: Record<string, GridPoint> = {},
): StationPlacement {
  const points = new Map<string, GridPoint>();
  const taken = new Set<string>();
  for (const station of stations) {
    const point = fixed[station.id];
    if (!point) continue;
    points.set(station.id, point);
    taken.add(keyOf(point));
  }

  const real = new Map(stations.map((s) => [s.id, gridPositionOf(s.lat, s.lon)]));
  const cost = (id: string, p: GridPoint) => {
    const r = real.get(id)!;
    return (r.col - p.col) ** 2 + (r.row - p.row) ** 2;
  };
  const free = stations.filter((s) => !points.has(s.id));
  // 1格子以内に陸の格子点がない駅だけ、陸と海の境界付近の海の格子点にも置く(設計ルール9章)。
  const placeable = (s: PlacedStationInput): GridPoint[] => {
    const within = pointsWithin(real.get(s.id)!);
    const land = within.filter((p) => s.island || isLand(p));
    return land.length > 0 ? land : within.filter((p) => isNearLand(p, isLand));
  };
  const candidates = new Map(free.map((s) => [s.id, placeable(s).filter((p) => !taken.has(keyOf(p)))]));

  for (const cluster of clustersOf(free.map((s) => s.id), candidates)) {
    for (const [id, point] of assign(cluster, candidates, cost)) {
      points.set(id, point);
      taken.add(keyOf(point));
    }
  }

  const issues: StationIssue[] = [];
  for (const station of free) {
    const placed = points.get(station.id);
    if (placed && !station.island && !isLand(placed)) issues.push({ id: station.id, reason: 'coast', point: placed });
    if (placed) continue;
    const point = nearestFree(real.get(station.id)!, (p) => !taken.has(keyOf(p)) && (station.island || isLand(p)));
    points.set(station.id, point);
    taken.add(keyOf(point));
    const hadLand = pointsWithin(real.get(station.id)!).some((p) => station.island || isLand(p));
    issues.push({ id: station.id, reason: hadLand ? 'overlap' : 'noLand', point });
  }
  return { points, issues };
}

/** 位置から縦・横それぞれ1格子以内の格子点(近い順)。 */
function pointsWithin(position: GridPoint): GridPoint[] {
  const span = (v: number) => {
    const values: number[] = [];
    for (let x = Math.ceil(v - MAX_STATION_SHIFT); x <= Math.floor(v + MAX_STATION_SHIFT); x++) values.push(x);
    return values;
  };
  const points = span(position.col).flatMap((col) => span(position.row).map((row) => ({ col, row })));
  const d = (p: GridPoint) => (p.col - position.col) ** 2 + (p.row - position.row) ** 2;
  return points.sort((p, q) => d(p) - d(q) || p.row - q.row || p.col - q.col);
}

/** 置ける格子点を共有する駅どうしを、ひとまとまりにする。 */
function clustersOf(ids: string[], candidates: Map<string, GridPoint[]>): string[][] {
  const parent = new Map(ids.map((id) => [id, id]));
  const find = (id: string): string => {
    const p = parent.get(id)!;
    if (p === id) return id;
    const root = find(p);
    parent.set(id, root);
    return root;
  };
  const owner = new Map<string, string>();
  for (const id of ids) {
    for (const p of candidates.get(id)!) {
      const other = owner.get(keyOf(p));
      if (other) parent.set(find(id), find(other));
      else owner.set(keyOf(p), id);
    }
  }
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const root = find(id);
    groups.set(root, [...(groups.get(root) ?? []), id]);
  }
  return [...groups.values()];
}

/** ひとまとまりの駅に、置ける駅の数が最も多く、ずれの合計が最も小さい格子点の割り当てを、すべて試して求める。 */
function assign(
  cluster: string[],
  candidates: Map<string, GridPoint[]>,
  cost: (id: string, p: GridPoint) => number,
): Map<string, GridPoint> {
  const order = [...cluster].sort((a, b) => candidates.get(a)!.length - candidates.get(b)!.length);
  let best = { placed: -1, cost: Infinity, chosen: new Map<string, GridPoint>() };
  const used = new Set<string>();
  const chosen = new Map<string, GridPoint>();
  const search = (index: number, placed: number, total: number) => {
    // 残りの駅をすべて置けても、見つけた割り当てに及ばなければ打ち切る。
    const canPlace = placed + (order.length - index);
    if (canPlace < best.placed || (canPlace === best.placed && total >= best.cost)) return;
    if (index === order.length) {
      best = { placed, cost: total, chosen: new Map(chosen) };
      return;
    }
    const id = order[index]!;
    for (const p of candidates.get(id)!) {
      if (used.has(keyOf(p))) continue;
      used.add(keyOf(p));
      chosen.set(id, p);
      search(index + 1, placed + 1, total + cost(id, p));
      chosen.delete(id);
      used.delete(keyOf(p));
    }
    search(index + 1, placed, total);
  };
  search(0, 0, 0);
  return best.chosen;
}

/** 位置にいちばん近い、条件に合う格子点。範囲の中になければ、いちばん近い格子点。 */
function nearestFree(position: GridPoint, ok: (p: GridPoint) => boolean): GridPoint {
  const center = { col: Math.round(position.col), row: Math.round(position.row) };
  let best: GridPoint | undefined;
  let bestDistance = Infinity;
  for (let dr = -FALLBACK_RADIUS; dr <= FALLBACK_RADIUS; dr++) {
    for (let dc = -FALLBACK_RADIUS; dc <= FALLBACK_RADIUS; dc++) {
      const p = { col: center.col + dc, row: center.row + dr };
      const d = (p.col - position.col) ** 2 + (p.row - position.row) ** 2;
      if (d < bestDistance && ok(p)) {
        best = p;
        bestDistance = d;
      }
    }
  }
  return best ?? center;
}
