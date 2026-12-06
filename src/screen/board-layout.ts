import type { GeoProjection } from 'd3-geo';
import { createGridProjection, type GridPoint } from '../board/grid';
import type { Square, SquareId } from '../board/types';

/** 地図の上の位置。長さの単位は、地図を描く座標のもの。 */
export type Point = { x: number; y: number };

/**
 * 1格子を描く長さ。初めの倍率(1倍)では、地図を描く座標の1が画面の1px になるので、
 * 横長の画面の地図の欄に横8・縦5格子ほどが入る。
 */
export const GRID_PX = 120;
/** マスのある範囲のまわりに描く余白(格子)。 */
const GRID_MARGIN = 2;

/** 盤面を地図に描く位置。 */
export type BoardLayout = {
  /** 盤面の全体を描く大きさ。 */
  width: number;
  height: number;
  /** マスの地図の上の位置。 */
  pointOf(id: SquareId): Point;
  /** 格子点の地図の上の位置。 */
  pointOfGridPoint(gridPoint: GridPoint): Point;
  /** 海岸線・国境・自然地理を描く投影。マスと同じ位置に描く。 */
  projection: GeoProjection;
};

/**
 * 格子の盤面を地図に描く位置を決める。格子と同じ投影で、1格子を GRID_PX として描く。実地図は変形しない。
 * マスのある格子の範囲に GRID_MARGIN の余白を足し、その左上を地図の原点にする。
 * マスは、緯度経度ではなく格子点に描く(駅は実際の位置から最大1格子ずれている)。
 * 格子点を持たないマスがあれば、例外を投げる。
 */
export function layoutBoard(squares: readonly Square[]): BoardLayout {
  const gridPointOf = (square: Square): GridPoint => {
    if (!square.gridPoint) throw new Error(`マス ${square.id} は格子点を持ちません`);
    return square.gridPoint;
  };
  const cols = squares.map((s) => gridPointOf(s).col);
  const rows = squares.map((s) => gridPointOf(s).row);
  const minCol = Math.min(...cols) - GRID_MARGIN;
  const minRow = Math.min(...rows) - GRID_MARGIN;
  const width = (Math.max(...cols) + GRID_MARGIN - minCol) * GRID_PX;
  const height = (Math.max(...rows) + GRID_MARGIN - minRow) * GRID_PX;
  // 格子の投影は、投影した1単位が1格子で、格子の (0, 0) が原点。それを GRID_PX 倍し、(minCol, minRow) を原点に移す。
  const base = createGridProjection();
  const [tx, ty] = base.translate();
  const projection = base.scale(base.scale() * GRID_PX).translate([(tx - minCol) * GRID_PX, (ty - minRow) * GRID_PX]);
  const pointOfGridPoint = ({ col, row }: GridPoint): Point => ({
    x: (col - minCol) * GRID_PX,
    y: (row - minRow) * GRID_PX,
  });
  const points = new Map<SquareId, Point>();
  for (const square of squares) points.set(square.id, pointOfGridPoint(gridPointOf(square)));
  return {
    width,
    height,
    projection,
    pointOfGridPoint,
    pointOf: (id) => {
      const point = points.get(id);
      if (!point) throw new Error(`マス ${id} は盤面にありません`);
      return point;
    },
  };
}
