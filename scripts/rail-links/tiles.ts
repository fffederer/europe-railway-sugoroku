// Overpass API に問い合わせる範囲(緯度経度2度四方のタイル)を決める。

export const TILE_DEGREES = 2;

export interface Tile {
  south: number;
  west: number;
  north: number;
  east: number;
}

type Point = { lat: number; lon: number };

const floorToTile = (v: number) => Math.floor(v / TILE_DEGREES) * TILE_DEGREES;
const tileAt = (south: number, west: number): Tile => ({ south, west, north: south + TILE_DEGREES, east: west + TILE_DEGREES });

/** 駅すべてを余白つきで囲む1つの長方形を、2度の格子に合わせたタイルに分ける(01 の試しの地域で使った範囲)。 */
export function tilesAround(stations: Point[], marginDegrees = 0.5): Tile[] {
  const south = floorToTile(Math.min(...stations.map((s) => s.lat)) - marginDegrees);
  const north = Math.max(...stations.map((s) => s.lat)) + marginDegrees;
  const west = floorToTile(Math.min(...stations.map((s) => s.lon)) - marginDegrees);
  const east = Math.max(...stations.map((s) => s.lon)) + marginDegrees;
  const tiles: Tile[] = [];
  for (let lat = south; lat < north; lat += TILE_DEGREES) {
    for (let lon = west; lon < east; lon += TILE_DEGREES) tiles.push(tileAt(lat, lon));
  }
  return tiles;
}

/**
 * 駅ごとに、余白つきの範囲(緯度経度で ±marginDegrees)にかかるタイルを集める。
 * 地域が広く、海や駅のない土地をはさむとき(アイスランドとフランスなど)に、
 * 1つの長方形で囲むより問い合わせを大きく減らせる。南から北、西から東の順に並べる。
 */
export function tilesNear(stations: Point[], marginDegrees: number): Tile[] {
  const found = new Map<string, Tile>();
  for (const { lat, lon } of stations) {
    for (let south = floorToTile(lat - marginDegrees); south < lat + marginDegrees; south += TILE_DEGREES) {
      for (let west = floorToTile(lon - marginDegrees); west < lon + marginDegrees; west += TILE_DEGREES) {
        found.set(`${south},${west}`, tileAt(south, west));
      }
    }
  }
  return [...found.values()].sort((a, b) => a.south - b.south || a.west - b.west);
}
