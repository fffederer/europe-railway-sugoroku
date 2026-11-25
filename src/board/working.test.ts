import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from './bundled';
import { gridPositionOf, latLonOfGridPoint } from './grid';
import { neighborsOf } from './types';
import { loadRegionalWorkingBoard, loadWorkingBoard, type WorkingBoardData } from './working';

/** パリとリールを、プラスマスとカードマスでつないだ、作業用の盤面のデータ。 */
const data: WorkingBoardData = {
  startStationId: 'paris',
  stations: [
    { id: 'paris', col: 30, row: 63, lat: 48.86, lon: 2.35, nameKana: 'パリ', nameEn: 'Paris', country: 'FR' },
    { id: 'lille', col: 32, row: 59, lat: 50.63, lon: 3.06, nameKana: 'リール', nameEn: 'Lille', country: 'FR' },
  ],
  squares: [
    { id: 'p1', kind: 'plus', col: 30, row: 61 },
    { id: 'p2', kind: 'card', col: 32, row: 61 },
  ],
  links: [
    { a: 'paris', b: 'p1' },
    { a: 'p1', b: 'p2' },
    { a: 'p2', b: 'lille' },
  ],
};

describe('作業用の盤面の読み込み', () => {
  const board = loadWorkingBoard(data);

  it('マスは格子点を持ち、駅は実際の緯度経度、駅以外のマスは格子点の緯度経度を持つ', () => {
    const paris = board.squares.find((s) => s.id === 'paris')!;
    expect(paris).toMatchObject({ kind: 'station', gridPoint: { col: 30, row: 63 }, lat: 48.86, lon: 2.35 });
    const p1 = board.squares.find((s) => s.id === 'p1')!;
    expect(p1.gridPoint).toEqual({ col: 30, row: 61 });
    expect(p1).toMatchObject(latLonOfGridPoint({ col: 30, row: 61 }));
    const back = gridPositionOf(p1.lat, p1.lon);
    expect(back.col).toBeCloseTo(30, 6);
  });

  it('ゲームの盤面として使える: 路線でつながり、同梱の駅の物件と、同梱のカード・金額を持つ', () => {
    expect(neighborsOf(board, 'p1')).toEqual(['paris', 'p2']);
    const bundled = loadBundledBoard();
    const bundledParis = bundled.squares.find((s) => s.id === 'paris');
    const paris = board.squares.find((s) => s.id === 'paris');
    expect(paris?.kind === 'station' && paris.properties).toEqual(
      bundledParis?.kind === 'station' && bundledParis.properties,
    );
    expect(board.cards).toBe(bundled.cards);
    expect(board.squareAmounts).toEqual(bundled.squareAmounts);
    // ランダムイベントの通れない駅間は、切り替えのときに新しい盤面に合わせて付け直す。
    expect(board.events ?? []).toEqual([]);
  });

  it('盤面データの整合性に問題があれば、例外を投げる', () => {
    const broken = { ...data, links: [...data.links, { a: 'p2', b: 'nowhere' }] };
    expect(() => loadWorkingBoard(broken)).toThrow(/unknownSquareInLink: p2-nowhere/);
  });
});

describe('地域ごとの作業用の盤面の読み込み', () => {
  /** パリ–リールに、航路を足す前で行けないダブリン(港)を足したもの。 */
  const regional: WorkingBoardData = {
    ...data,
    stations: [
      ...data.stations,
      { id: 'dublin', col: 17, row: 49, lat: 53.35, lon: -6.26, nameKana: 'ダブリン', nameEn: 'Dublin', country: 'IE', port: true },
    ],
  };

  it('航路を足す前で避けられない問題(行けないマス・航路のない港の駅)は、例外にせず返す', () => {
    const { board, problems } = loadRegionalWorkingBoard(regional);
    expect(board.squares.some((s) => s.id === 'dublin')).toBe(true);
    expect(problems.map((p) => `${p.code}: ${p.subject}`).sort()).toEqual([
      'portWithoutSeaRoute: dublin',
      'unreachableSquare: dublin',
    ]);
    expect(loadRegionalWorkingBoard(data).problems).toEqual([]);
  });

  it('ほかの整合性の問題があれば、例外を投げる', () => {
    const broken = { ...regional, links: [...regional.links, { a: 'p2', b: 'nowhere' }] };
    expect(() => loadRegionalWorkingBoard(broken)).toThrow(/unknownSquareInLink: p2-nowhere/);
  });
});
