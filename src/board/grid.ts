import { geoConicConformal } from 'd3-geo';
import type { Board, Square, SquareId } from './types';

/**
 * 格子: マスを置く縦横の升目。col は西から東へ、row は北から南へ増える整数。
 * 実地図は変形せず、地図と同じ投影法(正角円錐図法)の上で、1格子を約40kmにとる(docs/adr/0001-real-map-grid.md)。
 */
export type GridPoint = { col: number; row: number };

/** 1格子の長さ(km)。 */
export const GRID_KILOMETERS = 40;

/** 駅の格子点を、実際の位置からずらしてよい最大の格子数(縦・横それぞれ)。 */
export const MAX_STATION_SHIFT = 1;

const EARTH_RADIUS_KM = 6371;

/**
 * 格子の投影。地図の表示と同じ正角円錐図法(標準緯線 北緯43度・62度、中央経線 東経10度)で、
 * 投影した1単位が1格子になるよう縮尺を決め、アイスランド〜キプロス、ポルトガル〜モスクワが
 * 0以上の約100格子四方に入るよう原点をずらす。投影した座標が、そのまま格子の上の位置(col, row)になる。
 * 呼ぶたびに新しい投影を返すので、描画で切り抜きの範囲などを変えてよい。
 */
export function createGridProjection() {
  return geoConicConformal()
    .parallels([43, 62])
    .rotate([-10, 0])
    .scale(EARTH_RADIUS_KM / GRID_KILOMETERS)
    .translate([44, 218]);
}

const projection = createGridProjection();

/** 緯度経度の、格子の上での位置(小数)。 */
export function gridPositionOf(lat: number, lon: number): GridPoint {
  const projected = projection([lon, lat]);
  if (!projected) throw new Error(`緯度${lat}・経度${lon}を格子に投影できません`);
  return { col: projected[0], row: projected[1] };
}

/** 格子の上の位置(格子点か、小数の位置)の緯度経度。 */
export function latLonOfGridPoint({ col, row }: GridPoint): { lat: number; lon: number } {
  const inverted = projection.invert?.([col, row]);
  if (!inverted) throw new Error(`格子の位置 (${col}, ${row}) を緯度経度に戻せません`);
  return { lat: inverted[1], lon: inverted[0] };
}

/** 陸と海の境界付近とみなす、格子点からの縦・横の距離(格子)。 */
const COAST_REACH = 0.5;

/**
 * 格子点が陸にあるか、陸と海の境界付近(まわり縦横 COAST_REACH 格子以内の、隅・辺の中点のどれかが陸)にあるか。
 * 駅は、境界付近なら海の格子点に置いてよい(設計ルール9章)。
 */
export function isNearLand(point: GridPoint, isLand: (point: GridPoint) => boolean): boolean {
  for (const dc of [0, -COAST_REACH, COAST_REACH]) {
    for (const dr of [0, -COAST_REACH, COAST_REACH]) {
      if (isLand({ col: point.col + dc, row: point.row + dr })) return true;
    }
  }
  return false;
}

export type GridProblem = {
  code:
    | 'missingGridPoint'
    | 'sharedGridPoint'
    | 'diagonalLink'
    | 'linkOverSquare'
    | 'crossingLinks'
    | 'stationFarFromRealPosition'
    | 'offLand';
  /** 問題のあるマスの ID、路線・航路の両端("a-b")、交わる2本の路線・航路("a-b/c-d")。 */
  subject: string;
};

/** マスにつながる路線・航路の種類。 */
type LinkKinds = { rail: boolean; sea: boolean };

/** 格子点を、表の見出しなどに使う文字列("col,row")にする。 */
export const gridPointKey = ({ col, row }: GridPoint): string => `${col},${row}`;
const keyOf = gridPointKey;

/**
 * 格子の盤面の、格子にかかわる整合性を検証し、見つかった問題をすべて返す。問題がなければ空。
 * isLand は、格子点が陸にあるかを答える(表示に使う海岸線のデータで判定する。land.ts)。
 *
 * - どのマスも、整数の格子点にあり、2つのマスが同じ格子点にない。
 * - つながったマスどうしは同じ列か同じ行にあり(斜めがない)、路線・航路の線がほかのマスの上を通らず、ほかの線と交わらない
 *   (交わらないことは、生成スクリプトの「ほかのマスや接続と重ならない」に合わせて確かめる)。
 * - 駅は、実際の位置から縦・横それぞれ1格子以内の格子点にある(斜めには最大√2格子まで離れうる)。
 * - 駅と、陸の路線のマス(航路だけでつながるマス以外)は、陸の格子点にある。駅は、陸と海の境界付近(isNearLand)の海の格子点でもよい。
 *   小さな島の駅(island)と、海峡を鉄道のトンネルや橋で渡るマス(crossing)は除く。
 */
export function validateGridBoard(board: Board, isLand: (point: GridPoint) => boolean): GridProblem[] {
  const problems: GridProblem[] = [];
  const gridPoints = new Map<SquareId, GridPoint>();
  const squareAt = new Map<string, SquareId>();

  for (const square of board.squares) {
    const { gridPoint } = square;
    if (!gridPoint || !Number.isInteger(gridPoint.col) || !Number.isInteger(gridPoint.row)) {
      problems.push({ code: 'missingGridPoint', subject: square.id });
      continue;
    }
    gridPoints.set(square.id, gridPoint);
    if (squareAt.has(keyOf(gridPoint))) problems.push({ code: 'sharedGridPoint', subject: square.id });
    else squareAt.set(keyOf(gridPoint), square.id);
  }

  type Segment = { subject: string; from: GridPoint; to: GridPoint };
  const horizontal: Segment[] = [];
  const vertical: Segment[] = [];
  for (const { a, b } of board.links) {
    const from = gridPoints.get(a);
    const to = gridPoints.get(b);
    if (!from || !to) continue;
    const subject = `${a}-${b}`;
    if (from.col !== to.col && from.row !== to.row) {
      problems.push({ code: 'diagonalLink', subject });
      continue;
    }
    const segment = { subject, from, to };
    if (from.row === to.row) horizontal.push(segment);
    else vertical.push(segment);
    if (pointsBetween(from, to).some((p) => squareAt.has(keyOf(p)))) {
      problems.push({ code: 'linkOverSquare', subject });
    }
  }
  for (const h of horizontal) {
    const [west, east] = sorted(h.from.col, h.to.col);
    for (const v of vertical) {
      const [north, south] = sorted(v.from.row, v.to.row);
      const col = v.from.col;
      const row = h.from.row;
      if (west < col && col < east && north < row && row < south) {
        problems.push({ code: 'crossingLinks', subject: `${h.subject}/${v.subject}` });
      }
    }
  }

  const linkKinds = new Map<SquareId, LinkKinds>();
  for (const { a, b, sea } of board.links) {
    for (const id of [a, b]) {
      const kinds = linkKinds.get(id) ?? { rail: false, sea: false };
      if (sea) kinds.sea = true;
      else kinds.rail = true;
      linkKinds.set(id, kinds);
    }
  }
  for (const square of board.squares) {
    const gridPoint = gridPoints.get(square.id);
    if (!gridPoint) continue;
    if (square.kind === 'station' && !isNearRealPosition(square, gridPoint)) {
      problems.push({ code: 'stationFarFromRealPosition', subject: square.id });
    }
    const onLand = square.kind === 'station' ? isNearLand(gridPoint, isLand) : isLand(gridPoint);
    if (needsLand(square, linkKinds.get(square.id)) && !onLand) {
      problems.push({ code: 'offLand', subject: square.id });
    }
  }
  return problems;
}

const sorted = (x: number, y: number): [number, number] => (x <= y ? [x, y] : [y, x]);

/** 縦か横の直線の上で、両端を除く格子点。 */
function pointsBetween(from: GridPoint, to: GridPoint): GridPoint[] {
  const points: GridPoint[] = [];
  if (from.row === to.row) {
    const [lo, hi] = sorted(from.col, to.col);
    for (let col = lo + 1; col < hi; col++) points.push({ col, row: from.row });
  } else {
    const [lo, hi] = sorted(from.row, to.row);
    for (let row = lo + 1; row < hi; row++) points.push({ col: from.col, row });
  }
  return points;
}

function isNearRealPosition(square: Square, gridPoint: GridPoint): boolean {
  const real = gridPositionOf(square.lat, square.lon);
  // 格子点を緯度経度に戻して投影し直したときの誤差は許す。
  const limit = MAX_STATION_SHIFT + 1e-9;
  return Math.abs(real.col - gridPoint.col) <= limit && Math.abs(real.row - gridPoint.row) <= limit;
}

/** 陸の格子点に置くマスか。航路だけでつながるマスと、例外として認めたマスは海にあってよい。 */
function needsLand(square: Square, kinds: LinkKinds | undefined): boolean {
  if (square.kind === 'station') return !square.island;
  if (square.crossing) return false;
  const seaOnly = kinds !== undefined && kinds.sea && !kinds.rail;
  return !seaOnly;
}
