import { geoBounds, geoContains } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { latLonOfGridPoint, type GridPoint } from './grid';

/** 地図の表示に使う海岸線のデータ(world-atlas の countries-50m.json)の形。陸地は land にある。 */
export type LandAtlas = Topology<{ land: GeometryCollection }>;

/**
 * 格子点が陸にあるかを答える関数を作る。陸かどうかは、地図の表示に使う海岸線のデータ(陸地の形)で判定する。
 * 陸地の形はとても細かいので、島や大陸ごとの範囲(緯度経度の四角)で先に絞ってから、形の内側かを調べる。
 */
export function landTestOf(atlas: LandAtlas): (point: GridPoint) => boolean {
  const land = feature(atlas, atlas.objects.land) as Feature<Geometry> | FeatureCollection<Geometry>;
  const geometries = 'features' in land ? land.features.map((f) => f.geometry) : [land.geometry];
  const polygons = geometries.flatMap(polygonsOf).map((polygon) => {
    const [[west, south], [east, north]] = geoBounds(polygon);
    return { polygon, west, south, east, north };
  });
  return (point) => {
    const { lat, lon } = latLonOfGridPoint(point);
    const position: [number, number] = [lon, lat];
    return polygons.some(
      ({ polygon, west, south, east, north }) =>
        lat >= south &&
        lat <= north &&
        // 日付変更線をまたぐ陸地(ロシアの東端など)は、範囲の東西が入れ替わる。
        (west <= east ? lon >= west && lon <= east : lon >= west || lon <= east) &&
        geoContains(polygon, position),
    );
  };
}

function polygonsOf(geometry: Geometry): Polygon[] {
  switch (geometry.type) {
    case 'Polygon':
      return [geometry];
    case 'MultiPolygon':
      return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }));
    case 'GeometryCollection':
      return geometry.geometries.flatMap(polygonsOf);
    default:
      return [];
  }
}
