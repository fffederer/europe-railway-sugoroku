import { geoConicConformal, type GeoProjection } from 'd3-geo';
import type { MultiPoint } from 'geojson';
import { createGridProjection, type GridPoint } from '../board/grid';
import type { Square, SquareId } from '../board/types';

/** 地図の上の位置。長さの単位は、地図を描く座標のもの。 */
export type Point = { x: number; y: number };

/**
 * 格子の盤面で、1格子を描く長さ。初めの倍率(1倍)では、地図を描く座標の1が画面の1px になるので、
 * 横長の画面の地図の欄に横8・縦5格子ほどが入る。
 */
export const GRID_PX = 120;
/** 格子の盤面で、マスのある範囲のまわりに描く余白(格子)。 */
const GRID_MARGIN = 2;

/** 同梱の盤面(格子点を持たない、緯度経度で並べたマス)を描く大きさと余白。今までの表示のまま。 */
const PROJECTED_WIDTH = 2800;
const PROJECTED_HEIGHT = 2400;
const PROJECTED_PADDING = 120;

/** 盤面を地図に描く位置。 */
export type BoardLayout = {
  /** 格子の盤面か(マスがすべて格子点を持つか)。 */
  grid: boolean;
  /** 盤面の全体を描く大きさ。 */
  width: number;
  height: number;
  /** マスの地図の上の位置。 */
  pointOf(id: SquareId): Point;
  /** 格子の盤面で、格子点の地図の上の位置。格子の盤面でなければ null を返す。 */
  pointOfGridPoint(gridPoint: GridPoint): Point | null;
  /** 海岸線・国境・自然地理を描く投影。マスと同じ位置に描く。 */
  projection: GeoProjection;
};

/**
 * 盤面を地図に描く位置を決める。
 * 格子の盤面(マスがすべて格子点を持つ)では、格子と同じ投影で、1格子を GRID_PX として描く。実地図は変形しない。
 * そうでない同梱の盤面は、今までどおり、マスの緯度経度を投影して決まった大きさの地図に収める。
 */
export function layoutBoard(squares: readonly Square[]): BoardLayout {
  const gridded = isGridBoard(squares);
  const { projection, width, height, place, placeGridPoint } = gridded ? gridFrame(squares) : projectedFrame(squares);
  const points = new Map<SquareId, Point>();
  for (const square of squares) points.set(square.id, place(square));
  return {
    grid: gridded,
    width,
    height,
    projection,
    pointOfGridPoint: placeGridPoint,
    pointOf: (id) => {
      const point = points.get(id);
      if (!point) throw new Error(`マス ${id} は盤面にありません`);
      return point;
    },
  };
}

/** 格子の盤面(マスがすべて格子点を持つ)か。同梱の盤面は、切り替えまで格子点を持たない。 */
export function isGridBoard(squares: readonly Square[]): boolean {
  return squares.length > 0 && squares.every((s) => s.gridPoint);
}

type Frame = {
  projection: GeoProjection;
  width: number;
  height: number;
  place(square: Square): Point;
  placeGridPoint(gridPoint: GridPoint): Point | null;
};

/**
 * 格子の盤面の地図。マスのある格子の範囲に GRID_MARGIN の余白を足し、その左上を地図の原点にする。
 * マスは、緯度経度ではなく格子点に描く(駅は実際の位置から最大1格子ずれている)。
 */
function gridFrame(squares: readonly Square[]): Frame {
  const cols = squares.map((s) => s.gridPoint!.col);
  const rows = squares.map((s) => s.gridPoint!.row);
  const minCol = Math.min(...cols) - GRID_MARGIN;
  const minRow = Math.min(...rows) - GRID_MARGIN;
  const width = (Math.max(...cols) + GRID_MARGIN - minCol) * GRID_PX;
  const height = (Math.max(...rows) + GRID_MARGIN - minRow) * GRID_PX;
  // 格子の投影は、投影した1単位が1格子で、格子の (0, 0) が原点。それを GRID_PX 倍し、(minCol, minRow) を原点に移す。
  const base = createGridProjection();
  const [tx, ty] = base.translate();
  const projection = base.scale(base.scale() * GRID_PX).translate([(tx - minCol) * GRID_PX, (ty - minRow) * GRID_PX]);
  const placeGridPoint = ({ col, row }: GridPoint): Point => ({
    x: (col - minCol) * GRID_PX,
    y: (row - minRow) * GRID_PX,
  });
  return { projection, width, height, place: (square) => placeGridPoint(square.gridPoint!), placeGridPoint };
}

/** 同梱の盤面の地図。今までどおり、マスの緯度経度を投影して、決まった大きさに収める。 */
function projectedFrame(squares: readonly Square[]): Frame {
  const extent: MultiPoint = { type: 'MultiPoint', coordinates: squares.map((s) => [s.lon, s.lat]) };
  const projection = geoConicConformal()
    .parallels([43, 62])
    .rotate([-10, 0])
    .fitExtent(
      [
        [PROJECTED_PADDING, PROJECTED_PADDING],
        [PROJECTED_WIDTH - PROJECTED_PADDING, PROJECTED_HEIGHT - PROJECTED_PADDING],
      ],
      extent,
    );
  const place = (square: Square): Point => {
    const projected = projection([square.lon, square.lat]);
    if (!projected) throw new Error(`マス ${square.id} を地図上に投影できません`);
    return { x: projected[0], y: projected[1] };
  };
  return { projection, width: PROJECTED_WIDTH, height: PROJECTED_HEIGHT, place, placeGridPoint: () => null };
}
