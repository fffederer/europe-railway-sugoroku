import { describe, expect, it } from 'vitest';
import { latLonOfGridPoint } from '../board/grid';
import type { Square } from '../board/types';
import { GRID_PX, layoutBoard } from './board-layout';

/** 格子点 (col, row) にあるプラスマス。 */
const gridSquare = (id: string, col: number, row: number): Square => ({
  id,
  kind: 'plus',
  ...latLonOfGridPoint({ col, row }),
  gridPoint: { col, row },
});

/** 格子点を持たない(同梱の盤面の形の)マス。 */
const plainSquare = (id: string, lat: number, lon: number): Square => ({ id, kind: 'plus', lat, lon });

describe('盤面を地図に描く位置', () => {
  it('格子の盤面では、1格子を 120px として、格子点の間を縦横の同じ長さで描く', () => {
    expect(GRID_PX).toBe(120);
    const layout = layoutBoard([gridSquare('a', 30, 50), gridSquare('b', 33, 50), gridSquare('c', 33, 52)]);
    const a = layout.pointOf('a');
    const b = layout.pointOf('b');
    const c = layout.pointOf('c');
    expect(b.x - a.x).toBeCloseTo(360);
    expect(b.y).toBeCloseTo(a.y);
    expect(c.y - b.y).toBeCloseTo(240);
    expect(c.x).toBeCloseTo(b.x);
  });

  it('格子の盤面の地図は、マスのある格子の範囲に、まわりの余白を足した大きさで、マスはその内側にある', () => {
    const layout = layoutBoard([gridSquare('a', 30, 50), gridSquare('b', 33, 52)]);
    const a = layout.pointOf('a');
    const b = layout.pointOf('b');
    // 余白は四方に同じだけとる。
    expect(a.x).toBeGreaterThan(0);
    expect(a.x).toBeCloseTo(a.y);
    expect(layout.width - b.x).toBeCloseTo(a.x);
    expect(layout.height - b.y).toBeCloseTo(a.y);
    expect(layout.width).toBeCloseTo(3 * 120 + 2 * a.x);
    expect(layout.grid).toBe(true);
  });

  it('格子の盤面の海岸線は、マスと同じ投影で描く(格子点の緯度経度が、その格子点の位置に来る)', () => {
    const layout = layoutBoard([gridSquare('a', 30, 50), gridSquare('b', 40, 58)]);
    const { lat, lon } = latLonOfGridPoint({ col: 36, row: 53 });
    const [x, y] = layout.projection([lon, lat])!;
    const a = layout.pointOf('a');
    expect(x - a.x).toBeCloseTo(6 * 120);
    expect(y - a.y).toBeCloseTo(3 * 120);
  });

  it('格子点を持たない同梱の盤面は、今までどおり緯度経度を投影して、2800×2400 の地図に収める', () => {
    const layout = layoutBoard([plainSquare('paris', 48.86, 2.35), plainSquare('moscow', 55.75, 37.62)]);
    expect(layout.grid).toBe(false);
    expect(layout.width).toBe(2800);
    expect(layout.height).toBe(2400);
    const paris = layout.pointOf('paris');
    const moscow = layout.pointOf('moscow');
    expect(paris.x).toBeLessThan(moscow.x);
    for (const p of [paris, moscow]) {
      expect(p.x).toBeGreaterThanOrEqual(120 - 1e-6);
      expect(p.x).toBeLessThanOrEqual(2800 - 120 + 1e-6);
      expect(p.y).toBeGreaterThanOrEqual(120 - 1e-6);
      expect(p.y).toBeLessThanOrEqual(2400 - 120 + 1e-6);
    }
  });

  it('盤面にないマスの位置を聞くと、例外を投げる', () => {
    expect(() => layoutBoard([gridSquare('a', 1, 1)]).pointOf('zzz')).toThrow();
  });
});

describe('格子点の地図の上の位置', () => {
  it('格子の盤面では、マスのない格子点の位置も、マスと同じ間隔で決まる', () => {
    const layout = layoutBoard([gridSquare('a', 30, 50), gridSquare('b', 33, 52)]);
    const a = layout.pointOf('a');
    const p = layout.pointOfGridPoint({ col: 31, row: 49 })!;
    expect(p.x - a.x).toBeCloseTo(120);
    expect(p.y - a.y).toBeCloseTo(-120);
  });

  it('同梱の盤面には格子がないので、格子点の位置はない', () => {
    expect(layoutBoard([plainSquare('paris', 48.86, 2.35)]).pointOfGridPoint({ col: 1, row: 1 })).toBeNull();
  });
});
