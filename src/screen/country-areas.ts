import { geoContains, type GeoPermissibleObjects } from 'd3-geo';
import { feature, mergeArcs } from 'topojson-client';
import type { GeometryCollection, GeometryObject, MultiPolygon, Polygon, Topology } from 'topojson-specification';
import { countryOf, type CountryCode } from '../board/countries';

/**
 * 地図の国の塗り分けと国名。国の形は、背景の地図データ(world-atlas)から取る。
 * 帰属に争いのある地域は、日本政府の立場に合わせて描く: クリミアはウクライナ、北キプロスはキプロス、コソボは独立国。
 */

type Named = { name: string };
export type CountryAtlas = Topology<{ countries: GeometryCollection<Named>; land: GeometryCollection }>;

/** クリミアの中の1点(経度・緯度)。地図データではロシアの一部なので、これを含む部分をウクライナへ移す。 */
const CRIMEA: [number, number] = [34.1, 44.95];

/**
 * 国の描き方。atlas は地図データでの名前、color は塗る色の番号(隣り合う国は別の番号)。
 * label は国名を置く位置(緯度・経度)、span は国の大きさの目安(格子。面積の平方根)で、国名の文字の大きさを決める。
 */
export type CountryArea = { atlas: string; color: number; label: [lat: number, lon: number]; span: number };

/** 国ごとの描き方。label は、駅や線路に重なりにくい所を選んだもの。 */
export const COUNTRY_AREAS: Partial<Record<CountryCode, CountryArea>> = {
  AD: { atlas: 'Andorra', color: 3, label: [42.52, 1.58], span: 0.5 },
  AL: { atlas: 'Albania', color: 5, label: [40.95, 20.08], span: 4.2 },
  AT: { atlas: 'Austria', color: 2, label: [47.63, 15.20], span: 7.2 },
  BA: { atlas: 'Bosnia and Herz.', color: 4, label: [44.20, 17.64], span: 5.7 },
  BE: { atlas: 'Belgium', color: 3, label: [50.39, 4.50], span: 4.3 },
  BG: { atlas: 'Bulgaria', color: 1, label: [42.36, 25.71], span: 8.4 },
  BY: { atlas: 'Belarus', color: 1, label: [53.45, 28.60], span: 11.2 },
  CH: { atlas: 'Switzerland', color: 3, label: [46.79, 8.19], span: 5.0 },
  CY: { atlas: 'Cyprus', color: 0, label: [35.20, 33.35], span: 2.5 },
  CZ: { atlas: 'Czechia', color: 4, label: [49.74, 15.89], span: 6.9 },
  DE: { atlas: 'Germany', color: 0, label: [51.09, 10.43], span: 14.7 },
  DK: { atlas: 'Denmark', color: 1, label: [56.40, 9.51], span: 4.2 },
  EE: { atlas: 'Estonia', color: 0, label: [58.73, 25.45], span: 5.0 },
  ES: { atlas: 'Spain', color: 0, label: [40.52, -2.45], span: 17.7 },
  FI: { atlas: 'Finland', color: 3, label: [65.21, 27.63], span: 14.5 },
  FR: { atlas: 'France', color: 1, label: [46.77, 3.56], span: 18.2 },
  GB: { atlas: 'United Kingdom', color: 4, label: [54.99, -3.86], span: 11.5 },
  GR: { atlas: 'Greece', color: 0, label: [39.18, 22.03], span: 8.3 },
  HR: { atlas: 'Croatia', color: 2, label: [45.29, 18.31], span: 5.6 },
  HU: { atlas: 'Hungary', color: 5, label: [47.50, 20.28], span: 7.6 },
  IE: { atlas: 'Ireland', color: 5, label: [53.55, -8.58], span: 6.5 },
  IS: { atlas: 'Iceland', color: 1, label: [65.26, -18.88], span: 8.0 },
  IT: { atlas: 'Italy', color: 4, label: [41.88, 15.28], span: 12.5 },
  LI: { atlas: 'Liechtenstein', color: 1, label: [47.19, 9.54], span: 0.3 },
  LT: { atlas: 'Lithuania', color: 5, label: [55.23, 24.15], span: 6.3 },
  LU: { atlas: 'Luxembourg', color: 5, label: [49.77, 5.94], span: 1.3 },
  LV: { atlas: 'Latvia', color: 2, label: [56.94, 25.26], span: 6.3 },
  MC: { atlas: 'Monaco', color: 5, label: [43.5, 7.6], span: 0.1 },
  MD: { atlas: 'Moldova', color: 4, label: [47.06, 28.73], span: 4.5 },
  ME: { atlas: 'Montenegro', color: 0, label: [42.83, 19.38], span: 2.9 },
  MK: { atlas: 'Macedonia', color: 4, label: [41.49, 21.70], span: 4.0 },
  MT: { atlas: 'Malta', color: 3, label: [35.89, 14.45], span: 0.4 },
  NL: { atlas: 'Netherlands', color: 5, label: [53.03, 6.05], span: 4.7 },
  NO: { atlas: 'Norway', color: 2, label: [64.50, 12.42], span: 13.6 },
  PL: { atlas: 'Poland', color: 2, label: [53.29, 17.29], span: 13.8 },
  PT: { atlas: 'Portugal', color: 2, label: [39.02, -8.02], span: 7.5 },
  RO: { atlas: 'Romania', color: 2, label: [46.01, 25.10], span: 12.1 },
  RS: { atlas: 'Serbia', color: 3, label: [43.43, 20.73], span: 6.9 },
  RU: { atlas: 'Russia', color: 4, label: [58.24, 28.72], span: 37.6 },
  SE: { atlas: 'Sweden', color: 0, label: [62.35, 15.05], span: 16.6 },
  SI: { atlas: 'Slovenia', color: 3, label: [46.07, 14.65], span: 3.5 },
  SK: { atlas: 'Slovakia', color: 1, label: [48.44, 19.27], span: 5.4 },
  SM: { atlas: 'San Marino', color: 2, label: [43.7, 12.6], span: 0.2 },
  TR: { atlas: 'Turkey', color: 3, label: [40.25, 31.46], span: 16.5 },
  UA: { atlas: 'Ukraine', color: 0, label: [48.80, 31.12], span: 19.1 },
  VA: { atlas: 'Vatican', color: 5, label: [41.6, 12.3], span: 0.1 },
  XK: { atlas: 'Kosovo', color: 1, label: [42.54, 20.86], span: 2.6 },
};

type Shape = Polygon<Named> | MultiPolygon<Named>;

const polygonsOf = (shape: GeometryObject<Named>): number[][][] =>
  shape.type === 'Polygon' ? [shape.arcs] : shape.type === 'MultiPolygon' ? shape.arcs : [];

/** 帰属を直した、国の形の並び。もとの地図データは書き換えない。 */
export function countryShapes(atlas: CountryAtlas): GeometryCollection<Named> {
  const shapes = atlas.objects.countries.geometries as Shape[];
  const join = (shape: Shape, added: number[][][]): Shape => ({
    ...mergeArcs(atlas, [
      { type: 'MultiPolygon', arcs: [...polygonsOf(shape), ...added] },
    ] as never),
    id: shape.id,
    properties: shape.properties,
  }) as Shape;
  const named = (name: string): Shape | undefined => shapes.find((shape) => shape.properties?.name === name);
  const isCrimea = (arcs: number[][]): boolean =>
    geoContains(feature(atlas, { type: 'Polygon', arcs }) as never, CRIMEA);
  const russia = named('Russia');
  const crimea = russia ? polygonsOf(russia).filter(isCrimea) : [];
  const north = named('N. Cyprus');
  const geometries = shapes.flatMap((shape): Shape[] => {
    switch (shape.properties?.name) {
      case 'Russia':
        return [{ ...shape, type: 'MultiPolygon', arcs: polygonsOf(shape).filter((arcs) => !crimea.includes(arcs)) } as Shape];
      case 'Ukraine':
        return [join(shape, crimea)];
      case 'Cyprus':
        return [join(shape, north ? polygonsOf(north) : [])];
      case 'N. Cyprus':
        return [];
      default:
        return [shape];
    }
  });
  return { type: 'GeometryCollection', geometries };
}

/** 地図データでの国の名前。 */
export const atlasName = (shape: GeometryObject<Named>): string => (shape as Shape).properties?.name ?? '';

/** 1つの国の形を、描けるものにする。 */
export const shapeOf = (atlas: CountryAtlas, shape: GeometryObject<Named>): GeoPermissibleObjects =>
  feature(atlas, shape) as GeoPermissibleObjects;

/** 全体図で国名を描く、国の大きさの下限(画面の上の px)。これより小さい国の名前は、拡大したときだけ描く。 */
const MIN_OVERVIEW_SPAN = 26;

/**
 * 国名の文字の大きさ(画面の上の px)。描かないなら null。
 * 国の形に収まる大きさを目安にし、読めないほど小さくはしない。
 */
export function countryFontSize(name: string, spanPx: number, zoom: number, overview: boolean): number | null {
  if (overview && spanPx < MIN_OVERVIEW_SPAN) return null;
  const largest = overview ? 15 : 28 + 18 * zoom;
  const smallest = overview ? 9 : 14;
  return Math.min(largest, Math.max(smallest, (spanPx * 1.1) / name.length));
}

/** 国名を描く国の一覧。 */
export const COUNTRY_LABELS = Object.entries(COUNTRY_AREAS).map(([code, area]) => ({
  ...area,
  name: countryOf(code)!.nameKana,
}));
