import { geoContains, geoDistance, type GeoProjection } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, Polygon, Position } from 'geojson';
import type { Point } from './board-layout';

/** 大きく描く島: 島の中心 center から、scale 倍に描く。 */
export type EnlargedIsland = { center: Point; scale: number };

/**
 * 小さな島(陸の格子点に駅を置けない島)を、駅の格子点を含む必要最低限の大きさまで大きく描く倍率を決める。
 * ring は島の岸の線(地図の上の位置の並び)、target は駅の格子点、margin は格子点から岸までにとる余白。
 * 島の中心(形の重心)から、target が岸から margin 以上内側に入る、最小の倍率にする。
 * 大きくしなくても入っているなら null。
 */
export function enlargedIsland(ring: readonly Point[], target: Point, margin: number): EnlargedIsland | null {
  if (fitsIn(ring, target, margin)) return null;
  const center = centroidOf(ring);
  const scaled = (scale: number): Point[] =>
    ring.map((p) => ({ x: center.x + (p.x - center.x) * scale, y: center.y + (p.y - center.y) * scale }));
  // 入る倍率を見つけるまで倍にしてから、入らない倍率との間を二分して、最小の倍率に近づける。
  let low = 1;
  let high = 2;
  while (!fitsIn(scaled(high), target, margin)) {
    low = high;
    high *= 2;
    if (high > 1e6) return null;
  }
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (fitsIn(scaled(middle), target, margin)) high = middle;
    else low = middle;
  }
  return { center, scale: high };
}

/** 駅の実際の位置を含む陸の形がないときに、島とみなす陸の形の大きさ(縦横の長さ、格子)と、実際の位置からの距離(格子)の上限。 */
const SMALL_ISLAND_SIZE = 2;
const SMALL_ISLAND_DISTANCE = 1;

/**
 * 投影する前に遠い陸の形を除く、緯度経度の距離(ラジアン)。約3格子(120km)。
 * 1格子(40km)は、地球の半径(6371km)で割って約 0.0063 ラジアン。
 */
const NEARBY_LAND_RADIANS = 0.02;

/**
 * 小さな島の駅の島: 陸の形と、その岸の線の地図の上の位置。見つからなければ null。
 * 駅の実際の位置を含む陸の形か、なければ実際の位置から1格子以内にある小さな陸の形のうち、いちばん近いもの。
 * gridPx は、地図の上の1格子の長さ。
 */
export function islandOf(
  station: { lat: number; lon: number },
  polygons: Polygon[],
  projection: GeoProjection,
  gridPx: number,
): { polygon: Polygon; ring: Point[] } | null {
  const ringOf = (polygon: Polygon): Point[] =>
    polygon.coordinates[0]!.flatMap((p: Position) => {
      const projected = projection([p[0]!, p[1]!]);
      return projected ? [{ x: projected[0], y: projected[1] }] : [];
    });
  const position: [number, number] = [station.lon, station.lat];
  const containing = polygons.find((polygon) => geoContains(polygon, position));
  if (containing) return { polygon: containing, ring: ringOf(containing) };
  const real = projection(position);
  if (!real) return null;
  let best: { polygon: Polygon; ring: Point[] } | null = null;
  let bestDistance = SMALL_ISLAND_DISTANCE * gridPx;
  for (const polygon of polygons) {
    if (Math.min(...polygon.coordinates[0]!.map((p) => geoDistance([p[0]!, p[1]!], position))) > NEARBY_LAND_RADIANS) {
      continue;
    }
    const ring = ringOf(polygon);
    const xs = ring.map((p) => p.x);
    const ys = ring.map((p) => p.y);
    const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (size > SMALL_ISLAND_SIZE * gridPx) continue;
    const distance = Math.min(...ring.map((p) => Math.hypot(p.x - real[0], p.y - real[1])));
    if (distance <= bestDistance) {
      bestDistance = distance;
      best = { polygon, ring };
    }
  }
  return best;
}

/** 陸地の形(海岸線のデータの land)を、陸の形(多角形)ごとに分ける。 */
export function landPolygonsOf(shape: Feature<Geometry> | FeatureCollection<Geometry>): Polygon[] {
  const geometries = 'features' in shape ? shape.features.map((f) => f.geometry) : [shape.geometry];
  const flatten = (geometry: Geometry): Polygon[] => {
    switch (geometry.type) {
      case 'Polygon':
        return [geometry];
      case 'MultiPolygon':
        return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
      case 'GeometryCollection':
        return geometry.geometries.flatMap(flatten);
      default:
        return [];
    }
  };
  return geometries.flatMap(flatten);
}

/** 点 p が、岸の線 ring の内側にあり、岸から margin 以上離れているか。 */
function fitsIn(ring: readonly Point[], p: Point, margin: number): boolean {
  return contains(ring, p) && distanceToRing(ring, p) >= margin;
}

/** 点 p が岸の線 ring の内側にあるか。p から右へ引いた線が岸の線と交わる回数が奇数なら内側。 */
function contains(ring: readonly Point[], p: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]!;
    const b = ring[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** 点 p から岸の線 ring までの最短距離。線分ごとに、p にいちばん近い点との距離をとる。 */
function distanceToRing(ring: readonly Point[], p: Point): number {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j]!;
    const b = ring[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared));
    best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
  }
  return best;
}

/** 形の重心。面積がないときは、点の平均。 */
function centroidOf(ring: readonly Point[]): Point {
  let area = 0;
  let x = 0;
  let y = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j]!;
    const b = ring[i]!;
    const cross = a.x * b.y - b.x * a.y;
    area += cross;
    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  }
  if (Math.abs(area) < 1e-12) {
    return {
      x: ring.reduce((sum, p) => sum + p.x, 0) / ring.length,
      y: ring.reduce((sum, p) => sum + p.y, 0) / ring.length,
    };
  }
  return { x: x / (3 * area), y: y / (3 * area) };
}
