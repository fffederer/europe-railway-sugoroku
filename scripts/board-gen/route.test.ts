import { describe, expect, it } from 'vitest';
import type { GridPoint } from '../../src/board/grid';
import { chooseSeaSquares, chooseSquares, findRoute, findSeaRoute, MAX_GAP, SEA_MAX_GAP, squareRange } from './route';

const everywhereLand = () => true;
const free = () => true;
const p = (col: number, row: number): GridPoint => ({ col, row });
const line = (...points: [number, number][]) => points.map(([c, r]) => p(c, r));

/** 経路の曲がる所(前後で向きが変わる格子点)。 */
function bendsOf(path: GridPoint[]): GridPoint[] {
  return path.filter((_, i) => {
    if (i === 0 || i === path.length - 1) return false;
    const a = path[i - 1]!;
    const b = path[i + 1]!;
    return a.col !== b.col && a.row !== b.row;
  });
}

describe('駅間の経路', () => {
  it('同じ行の2駅は、まっすぐな経路でつなぐ', () => {
    expect(findRoute(p(0, 0), p(3, 0), free, everywhereLand)).toEqual(line([0, 0], [1, 0], [2, 0], [3, 0]));
  });

  it('列も行も違う2駅は、縦横の線でつなぎ、曲がる所は1か所', () => {
    const path = findRoute(p(0, 0), p(2, 3), free, everywhereLand)!;
    expect(path).toHaveLength(6);
    expect(bendsOf(path)).toHaveLength(1);
    for (let i = 1; i < path.length; i++) {
      expect(Math.abs(path[i]!.col - path[i - 1]!.col) + Math.abs(path[i]!.row - path[i - 1]!.row)).toBe(1);
    }
  });

  it('ほかのマスや経路がある格子点は通らない', () => {
    const blocked = new Set(['1,0', '2,0']);
    const path = findRoute(p(0, 0), p(3, 0), (q) => !blocked.has(`${q.col},${q.row}`), everywhereLand)!;
    expect(path.some((q) => blocked.has(`${q.col},${q.row}`))).toBe(false);
    expect(path[path.length - 1]).toEqual(p(3, 0));
  });

  it('海の格子点では曲がらない', () => {
    const isLand = (q: GridPoint) => !(q.col === 2 && q.row === 0) && !(q.col === 0 && q.row === 2);
    const path = findRoute(p(0, 0), p(2, 2), free, isLand)!;
    for (const bend of bendsOf(path)) expect(isLand(bend)).toBe(true);
  });

  it(`海を通るのは、続けて${MAX_GAP - 1}格子までで、それより広い海は渡らない`, () => {
    const narrow = (q: GridPoint) => q.col < 1 || q.col > MAX_GAP - 1;
    expect(findRoute(p(0, 0), p(MAX_GAP + 1, 0), free, narrow)).toBeDefined();
    const wide = (q: GridPoint) => q.col < 1 || q.col > MAX_GAP;
    expect(findRoute(p(0, 0), p(MAX_GAP + 2, 0), free, wide)).toBeUndefined();
  });

  it(`遠回りは、2駅の縦横の距離の${'1.5倍'}(短い線では2格子)まで`, () => {
    // (0,0)→(4,0) の間をふさぎ、上下に回り込ませる。回り込みが長すぎるとつなげない。
    const wall = (height: number) => (q: GridPoint) => !(q.col === 2 && Math.abs(q.row) <= height);
    expect(findRoute(p(0, 0), p(4, 0), wall(0), everywhereLand)).toBeDefined();
    expect(findRoute(p(0, 0), p(4, 0), wall(3), everywhereLand)).toBeUndefined();
  });

  it('同じ長さの経路がいくつもあるとき、揺らぎ(jitter)を変えると別の経路を選べる', () => {
    const found = new Set<string>();
    for (let seed = 0; seed < 10; seed++) {
      const jitter = (q: GridPoint) => ((q.col * 7 + q.row * 13 + seed * 31) % 5) / 5;
      const path = findRoute(p(0, 0), p(1, 1), free, everywhereLand, jitter)!;
      found.add(JSON.stringify(path[1]));
    }
    expect(found.size).toBe(2);
  });

  it('つなげないときは undefined', () => {
    const walled = (q: GridPoint) => q.col !== 1;
    expect(findRoute(p(0, 0), p(2, 0), walled, everywhereLand)).toBeUndefined();
  });
});

describe('経路の上のマス', () => {
  const straight = line([0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0]);

  it(`マスの数は、接続1本が${MAX_GAP}格子以内になる数から、途中の陸の格子点の数まで`, () => {
    // 7格子の直線: 接続3格子以内なら途中に2マス要り、途中の格子点は6つ。
    expect(squareRange(straight, everywhereLand)).toEqual({ min: 2, max: 6 });
    const isLand = (q: GridPoint) => q.col !== 3;
    expect(squareRange(straight, isLand)).toEqual({ min: 2, max: 5 });
  });

  it('曲がる所には必ずマスを置く', () => {
    const bent = line([0, 0], [1, 0], [1, 1], [1, 2]);
    expect(squareRange(bent, everywhereLand)).toEqual({ min: 1, max: 2 });
    expect(chooseSquares(bent, everywhereLand, 1)).toEqual([p(1, 0)]);
  });

  it('マスは、決めた数だけ、接続の長さがなるべくそろうように陸の格子点に置く', () => {
    expect(chooseSquares(straight, everywhereLand, 2)).toHaveLength(2);
    const three = chooseSquares(straight, everywhereLand, 3);
    expect(three).toHaveLength(3);
    const cols = [0, ...three.map((q) => q.col), 7];
    for (let i = 1; i < cols.length; i++) expect(cols[i]! - cols[i - 1]!).toBeLessThanOrEqual(MAX_GAP);
    expect(cols).toEqual([...cols].sort((a, b) => a - b));
    const isLand = (q: GridPoint) => q.col !== 3;
    expect(chooseSquares(straight, isLand, 5).some((q) => q.col === 3)).toBe(false);
  });

  it('分岐のマスを置く所(経路の番号)を指定すると、そこには必ずマスを置く', () => {
    // 3格子の直線は、マスなしでもつなげるが、真ん中の (1,0) を指定すると、そこに置く。
    const short = line([0, 0], [1, 0], [2, 0], [3, 0]);
    expect(squareRange(short, everywhereLand)).toEqual({ min: 0, max: 2 });
    expect(squareRange(short, everywhereLand, [1])).toEqual({ min: 1, max: 2 });
    expect(chooseSquares(short, everywhereLand, 1, [1])).toEqual([p(1, 0)]);
    expect(chooseSquares(short, everywhereLand, 2, [1])).toContainEqual(p(1, 0));
  });

  it('隣り合う駅の経路には、マスを置かない', () => {
    expect(squareRange(line([0, 0], [1, 0]), everywhereLand)).toEqual({ min: 0, max: 0 });
    expect(chooseSquares(line([0, 0], [1, 0]), everywhereLand, 0)).toEqual([]);
  });
});

describe('航路の経路とマス', () => {
  const straight = (n: number) => Array.from({ length: n + 1 }, (_, i) => p(i, 0));

  it('接続1本が SEA_MAX_GAP 格子以内になる最も少ない数のマスを、等しい間隔で置く', () => {
    const squares = chooseSeaSquares(straight(12), () => false);
    expect(squares).toEqual(line([4, 0], [8, 0]));
    expect(chooseSeaSquares(straight(SEA_MAX_GAP), () => false)).toEqual([]);
  });

  it('曲がる所には必ずマスを置き、等しい間隔の位置が陸なら隣の海にずらす', () => {
    const path = [...straight(6), ...line([6, 1], [6, 2])];
    expect(chooseSeaSquares(path, () => false)).toEqual(line([3, 0], [6, 0]));
    expect(chooseSeaSquares(straight(12), (q) => q.col === 4)).toEqual(line([3, 0], [8, 0]));
  });

  it('海を通る経路を選び、陸は海だけで通れない所でだけ通る', () => {
    // 列3〜5の行0〜1が陸の半島。海を回れば陸を通らずに着ける。
    const peninsula = (q: GridPoint) => q.col >= 3 && q.col <= 5 && q.row >= -10 && q.row <= 1;
    const path = findSeaRoute(p(0, 0), p(8, 0), free, peninsula)!;
    expect(path.slice(1, -1).some(peninsula)).toBe(false);
    // ほかのマスや経路のある所は通らず、囲まれていればつなげない。
    const walled = (q: GridPoint) => !(q.col === 1 || q.col === -1 || q.row === 1 || q.row === -1) || q.col > 1 || q.col < -1 || q.row > 1 || q.row < -1;
    expect(findSeaRoute(p(0, 0), p(8, 0), (q) => !(Math.abs(q.col) + Math.abs(q.row) === 1) && walled(q), () => false)).toBeUndefined();
  });
});
