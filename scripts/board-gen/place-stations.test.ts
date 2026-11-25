import { describe, expect, it } from 'vitest';
import { latLonOfGridPoint, type GridPoint } from '../../src/board/grid';
import { placeStations, type PlacedStationInput } from './place-stations';

const everywhereLand = () => true;

/** 格子の上の位置 (col, row)(小数でよい)を実際の位置とする駅。 */
function at(id: string, col: number, row: number, extra: Partial<PlacedStationInput> = {}): PlacedStationInput {
  return { id, ...latLonOfGridPoint({ col, row }), ...extra };
}

const pointOf = (result: ReturnType<typeof placeStations>, id: string): GridPoint | undefined => result.points.get(id);

describe('駅の配置', () => {
  it('駅を、実際の位置にいちばん近い陸の格子点に置く', () => {
    const result = placeStations([at('a', 10.2, 20.7)], everywhereLand);
    expect(pointOf(result, 'a')).toEqual({ col: 10, row: 21 });
    expect(result.issues).toEqual([]);
  });

  it('いちばん近い格子点が海なら、1格子以内のほかの陸の格子点に置く', () => {
    const isLand = ({ col, row }: GridPoint) => !(col === 10 && row === 21);
    const result = placeStations([at('a', 10.2, 20.7)], isLand);
    expect(pointOf(result, 'a')).toEqual({ col: 10, row: 20 });
    expect(result.issues).toEqual([]);
  });

  it('同じ格子点を取り合う駅どうしは、ずれの合計が最も小さくなるように分ける', () => {
    // a は (10,20) がいちばん近いが、b にとっては (10,20) しか近くにないので、a が (11,20) に動く。
    const isLand = ({ col, row }: GridPoint) => row === 20 && (col === 10 || col === 11);
    const result = placeStations([at('a', 10.4, 20), at('b', 9.6, 20)], isLand);
    expect(pointOf(result, 'b')).toEqual({ col: 10, row: 20 });
    expect(pointOf(result, 'a')).toEqual({ col: 11, row: 20 });
    expect(result.issues).toEqual([]);
  });

  it('1格子以内に陸の格子点がない駅は、近くの陸に置き、報告する', () => {
    const isLand = ({ col }: GridPoint) => col >= 13;
    const result = placeStations([at('a', 10.2, 20)], isLand);
    expect(pointOf(result, 'a')).toEqual({ col: 13, row: 20 });
    expect(result.issues).toEqual([{ id: 'a', reason: 'noLand', point: { col: 13, row: 20 } }]);
  });

  it('1格子以内に陸の格子点がない駅は、1格子以内の陸と海の境界付近の海の格子点に置き、報告する', () => {
    // (11, y) は海だが、0.5格子東の (11.5, y) は陸なので、境界付近。
    const isLand = ({ col }: GridPoint) => col >= 11.4;
    const result = placeStations([at('a', 10.2, 20)], isLand);
    expect(pointOf(result, 'a')).toEqual({ col: 11, row: 20 });
    expect(result.issues).toEqual([{ id: 'a', reason: 'coast', point: { col: 11, row: 20 } }]);
  });

  it('1格子以内に陸の格子点がある駅は、境界付近の海の格子点がもっと近くても、陸に置く', () => {
    const isLand = ({ col }: GridPoint) => col >= 10.6;
    const result = placeStations([at('a', 10.2, 20)], isLand);
    expect(pointOf(result, 'a')).toEqual({ col: 11, row: 20 });
    expect(result.issues).toEqual([]);
  });

  it('1格子以内の陸の格子点がほかの駅で埋まっている駅は、近くの空いた陸に置き、重なりとして報告する', () => {
    const isLand = ({ row }: GridPoint) => row === 20;
    const result = placeStations([at('a', 10.5, 20.5), at('b', 10.5, 20.5), at('c', 10.5, 20.5)], isLand);
    // 1格子以内の陸は (10,20)・(11,20) の2つだけなので、1つの駅はその外に置く。
    const placed = new Set(['a', 'b', 'c'].map((id) => pointOf(result, id)!.col));
    expect(placed.size).toBe(3);
    for (const col of [10, 11]) expect(placed.has(col)).toBe(true);
    expect(result.issues.map((i) => i.reason)).toEqual(['overlap']);
    expect([9, 12]).toContain(result.issues[0]!.point.col);
  });

  it('小さな島の駅は、海の格子点にも置ける', () => {
    const result = placeStations([at('a', 10.2, 20.1, { island: true })], () => false);
    expect(pointOf(result, 'a')).toEqual({ col: 10, row: 20 });
    expect(result.issues).toEqual([]);
  });

  it('手で書いた位置の駅は、その格子点に置き、ほかの駅はそこを避ける', () => {
    const result = placeStations([at('a', 10.1, 20), at('b', 10.3, 20)], everywhereLand, {
      b: { col: 10, row: 20 },
    });
    expect(pointOf(result, 'b')).toEqual({ col: 10, row: 20 });
    expect(pointOf(result, 'a')).not.toEqual({ col: 10, row: 20 });
  });
});
