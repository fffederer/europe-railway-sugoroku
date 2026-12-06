import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { BUNDLED_NATURAL_FEATURES, type LatLon, type NaturalFeature } from '../board/natural-features';
import { layoutBoard, type Point } from './board-layout';
import { placeNaturalLabel, type Rect } from './natural-labels';

/** 駅の丸の半径(マスの丸より大きい)。名称の範囲がこれより近ければ、マスに重なっている。 */
const SQUARE_RADIUS = 9;

const overlapsSquare = (rect: Rect, p: Point): boolean =>
  p.x > rect.left - SQUARE_RADIUS &&
  p.x < rect.left + rect.width + SQUARE_RADIUS &&
  p.y > rect.top - SQUARE_RADIUS &&
  p.y < rect.top + rect.height + SQUARE_RADIUS;

describe('自然地理の名称の位置', () => {
  const sea: NaturalFeature = { kind: 'sea', nameKana: 'テスト海', nameEn: 'Test Sea', label: [0, 0] };
  const at = (x: number, y: number) => (): Point => ({ x, y });

  it('決めた位置が空いていれば、そこに置く', () => {
    const placed: Rect[] = [];
    expect(placeNaturalLabel(sea, at(500, 500), [], [], placed)?.at).toEqual({ x: 500, y: 500 });
    expect(placed).toHaveLength(1);
  });

  it('決めた位置にマスがあれば、マスに重ならない近くの位置へずらす', () => {
    const squares = [{ x: 500, y: 500 }];
    const placement = placeNaturalLabel(sea, at(500, 500), [], squares, [])!;
    expect(placement.at).not.toEqual({ x: 500, y: 500 });
    expect(overlapsSquare(placement.rect, squares[0]!)).toBe(false);
  });

  it('マスに重ならないことを、先に置いた名称に重ならないことより優先する', () => {
    const squares = [{ x: 500, y: 500 }];
    // 決めた位置(名称の範囲は横 460〜540・縦 482〜520)のまわりを、先に置いた名称が囲む。
    // ずらした位置は、どれも先に置いた名称に重なる。
    const placed: Rect[] = [
      { left: 0, top: 0, width: 1000, height: 482 },
      { left: 0, top: 520, width: 1000, height: 480 },
      { left: 0, top: 0, width: 460, height: 1000 },
      { left: 540, top: 0, width: 460, height: 1000 },
    ];
    const placement = placeNaturalLabel(sea, at(500, 500), [], squares, placed)!;
    expect(overlapsSquare(placement.rect, squares[0]!)).toBe(false);
  });

  it('同梱の盤面で、どの名称も駅やマスに重ならない', () => {
    const board = loadBundledBoard();
    const layout = layoutBoard(board.squares);
    const project = ([lat, lon]: LatLon): Point | null => {
      const p = layout.projection([lon, lat]);
      return p ? { x: p[0], y: p[1] } : null;
    };
    const squares = board.squares.map((s) => layout.pointOf(s.id));
    const rails = board.links.map((l) => [layout.pointOf(l.a), layout.pointOf(l.b)] as const);
    const placed: Rect[] = [];
    const overlapping: string[] = [];
    for (const feature of BUNDLED_NATURAL_FEATURES) {
      const placement = placeNaturalLabel(feature, project, rails, squares, placed);
      expect(placement, feature.nameKana).not.toBeNull();
      const hit = squares.filter((p) => overlapsSquare(placement!.rect, p)).length;
      if (hit > 0) overlapping.push(`${feature.nameKana}(${hit}マス)`);
    }
    expect(overlapping).toEqual([]);
  });
});
