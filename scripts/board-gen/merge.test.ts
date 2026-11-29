import { describe, expect, it } from 'vitest';
import type { WorkingBoardData } from '../../src/board/working';
import type { StationInput } from './generate';
import { mergeRegions, type RegionBoard, type RegionInput } from './merge';

const station = (id: string, extra: Partial<StationInput> = {}): StationInput => ({
  id,
  nameKana: id,
  nameEn: id,
  lat: 50,
  lon: 10,
  ...extra,
});

const boardOf = (start: string, ids: string[], col: number): WorkingBoardData => ({
  startStationId: start,
  stations: ids.map((id, i) => ({ ...station(id), col: col + i * 2, row: 0 })),
  squares: [{ id: `${ids[0]}.${ids[1]}.1`, kind: 'plus', col: col + 1, row: 0 }],
  links: [
    { a: ids[0]!, b: `${ids[0]}.${ids[1]}.1` },
    { a: `${ids[0]}.${ids[1]}.1`, b: ids[1]! },
  ],
});

const west: RegionBoard = { stations: [station('a', { port: true }), station('b')], board: boardOf('a', ['a', 'b'], 0) };
const east: RegionBoard = { stations: [station('c'), station('d')], board: boardOf('c', ['c', 'd'], 10) };
const own: RegionInput = {
  stations: [],
  links: [{ a: 'b', b: 'c' }],
  manual: { notes: ['全体'], seaRoutes: [['b', 'c']] },
};

describe('地域の盤面をつなげる', () => {
  it('地域の盤面をつなげて土台にし、足す線と指定は盤面全体のフォルダのものだけを使う', () => {
    const merged = mergeRegions([west, east], own);
    expect(merged.stations.map((s) => s.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(merged.base.startStationId).toBe('a');
    expect(merged.base.stations.map((s) => s.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(merged.base.squares).toHaveLength(2);
    expect(merged.base.links).toHaveLength(4);
    expect(merged.links).toEqual(own.links);
    expect(merged.manual).toEqual(own.manual);
  });

  it('港の印は、航路の端の駅にだけ付ける', () => {
    const merged = mergeRegions([west, east], own);
    expect(merged.stations.filter((s) => s.port).map((s) => s.id)).toEqual(['b', 'c']);
  });

  it('カード売り場の駅に cardShop を付け、一覧にない駅を指定したら例外を投げる', () => {
    const merged = mergeRegions([west, east], own, ['a', 'd']);
    expect(merged.stations.filter((s) => s.cardShop).map((s) => s.id)).toEqual(['a', 'd']);
    expect(() => mergeRegions([west], own, ['zzz'])).toThrow(/zzz/);
  });

  it('同じ駅や同じマスが2つの地域にあれば、例外を投げる', () => {
    expect(() => mergeRegions([west, west], own)).toThrow(/駅 a/);
    const sameSquare: RegionBoard = { ...east, board: { ...east.board, squares: west.board.squares } };
    expect(() => mergeRegions([west, sameSquare], own)).toThrow(/マス a\.b\.1/);
  });
});

describe('地域の盤面の重なり', () => {
  // 西の地域の a–b の駅間(a (0,0)、マス (1,0)、b (3,0))が、東の地域の駅 c (2,0) の上を通り、マス (1,0) は東の c–d のマスと重なる。
  const westBoard: WorkingBoardData = {
    startStationId: 'a',
    stations: [
      { ...station('a'), col: 0, row: 0 },
      { ...station('b'), col: 3, row: 0 },
      { ...station('e'), col: 0, row: 3 },
    ],
    squares: [
      { id: 'a.b.1', kind: 'plus', col: 1, row: 0 },
      { id: 'a.e.1', kind: 'minus', col: 0, row: 2 },
    ],
    links: [
      { a: 'a', b: 'a.b.1' },
      { a: 'a.b.1', b: 'b' },
      { a: 'a', b: 'a.e.1' },
      { a: 'a.e.1', b: 'e' },
    ],
  };
  const eastBoard: WorkingBoardData = {
    startStationId: 'c',
    stations: [
      { ...station('c'), col: 2, row: 0 },
      { ...station('d'), col: 1, row: -2 },
    ],
    squares: [{ id: 'c.d.1', kind: 'card', col: 1, row: 0 }],
    links: [
      { a: 'c', b: 'c.d.1' },
      { a: 'c.d.1', b: 'd' },
    ],
  };
  const regions: RegionBoard[] = [
    { stations: westBoard.stations.map(({ col: _c, row: _r, ...s }) => s), board: westBoard },
    { stations: eastBoard.stations.map(({ col: _c, row: _r, ...s }) => s), board: eastBoard },
  ];

  it('ほかの地域のマスや接続と重なる駅間を土台から外し、その駅間を引き直す線にする', () => {
    const merged = mergeRegions(regions, { stations: [], links: [], manual: {} });
    expect(merged.base.squares.map((s) => s.id)).toEqual(['a.e.1']);
    expect(merged.base.links).toEqual([
      { a: 'a', b: 'a.e.1' },
      { a: 'a.e.1', b: 'e' },
    ]);
    expect(merged.links).toEqual([
      { a: 'a', b: 'b' },
      { a: 'c', b: 'd' },
    ]);
    expect(merged.rerouted).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
  });
});

describe('手で指定した駅間の引き直し', () => {
  it('両端の駅を含む鎖を土台から外し、引き直す線にする(盤面全体の指定で経路を直すため)', () => {
    const merged = mergeRegions([west, east], { stations: [], links: [], manual: {} }, [], [['b', 'a']]);
    expect(merged.base.squares.map((s) => s.id)).toEqual(['c.d.1']);
    expect(merged.rerouted).toEqual([['a', 'b']]);
    expect(merged.links).toEqual([{ a: 'a', b: 'b' }]);
  });

  it('どの鎖にもない駅間を指定したら、例外を投げる', () => {
    expect(() => mergeRegions([west, east], { stations: [], links: [], manual: {} }, [], [['a', 'c']])).toThrow(/a–c/);
  });
});

describe('分岐のマスでつながった鎖の重なり', () => {
  // 西の地域の a・b・e が分岐のマス (2,0) でつながり、そのマスが東の地域の駅 c と重なる。
  const westBoard: WorkingBoardData = {
    startStationId: 'a',
    stations: [
      { ...station('a'), col: 0, row: 0 },
      { ...station('b'), col: 4, row: 0 },
      { ...station('e'), col: 2, row: 3 },
    ],
    squares: [{ id: 'a.b.1', kind: 'plus', col: 2, row: 0 }],
    links: [
      { a: 'a', b: 'a.b.1' },
      { a: 'a.b.1', b: 'b' },
      { a: 'a.b.1', b: 'e' },
    ],
  };
  const eastBoard: WorkingBoardData = { startStationId: 'c', stations: [{ ...station('c'), col: 2, row: 0 }], squares: [], links: [] };

  it('鎖ごと外し、端の駅どうしを縦横の距離の合計が最も短くなる組で引き直す', () => {
    const merged = mergeRegions(
      [
        { stations: [], board: westBoard },
        { stations: [], board: eastBoard },
      ],
      { stations: [], links: [], manual: {} },
    );
    expect(merged.base.links).toEqual([]);
    // a–b は4格子、a–e・b–e は5格子。a–b と、a か b から e への1本。
    expect(merged.rerouted).toEqual([
      ['a', 'b'],
      ['a', 'e'],
    ]);
  });
});
