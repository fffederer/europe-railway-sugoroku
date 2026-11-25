import { describe, expect, it } from 'vitest';
import { gridPositionOf, isNearLand, latLonOfGridPoint, validateGridBoard, type GridPoint } from './grid';
import { monthly, noMischief } from './testing';
import type { Board, Link, Square } from './types';

const everywhereLand = () => true;

/** 格子点 (col, row) にある駅。実際の位置も、その格子点にあるものとする。 */
function station(id: string, col: number, row: number, extra: Partial<Square> = {}): Square {
  return {
    id,
    kind: 'station',
    ...latLonOfGridPoint({ col, row }),
    gridPoint: { col, row },
    nameKana: id,
    nameEn: id,
    properties: [],
    ...extra,
  } as Square;
}

function plain(id: string, col: number, row: number, extra: Partial<Square> = {}): Square {
  return { id, kind: 'plus', ...latLonOfGridPoint({ col, row }), gridPoint: { col, row }, ...extra } as Square;
}

function board(squares: Square[], links: [string, string, true?][]): Board {
  return {
    startStationId: squares[0]!.id,
    squares,
    links: links.map(([a, b, sea]): Link => (sea ? { a, b, sea } : { a, b })),
    squareAmounts: { plus: monthly(() => [1_000_000]), minus: monthly(() => [1_000_000]), yearlyGrowth: 0.2 },
    cards: [],
    kobold: noMischief,
  };
}

const codes = (b: Board, isLand: (p: GridPoint) => boolean = everywhereLand) =>
  validateGridBoard(b, isLand).map((p) => `${p.code}: ${p.subject}`);

describe('格子の位置', () => {
  it('格子点の緯度経度を格子に戻すと、同じ格子点になる', () => {
    const { lat, lon } = latLonOfGridPoint({ col: 40, row: 60 });
    const back = gridPositionOf(lat, lon);
    expect(back.col).toBeCloseTo(40, 6);
    expect(back.row).toBeCloseTo(60, 6);
  });

  it('1格子は約40kmで、北が上(行が小さい)', () => {
    const paris = gridPositionOf(48.86, 2.35);
    const lyon = gridPositionOf(45.76, 4.84);
    // パリ–リヨンは約390km。
    expect(Math.hypot(lyon.col - paris.col, lyon.row - paris.row)).toBeCloseTo(390 / 40, 0);
    expect(lyon.row).toBeGreaterThan(paris.row);
  });

  it('ヨーロッパ全体(アイスランド〜キプロス、ポルトガル〜モスクワ)が、0以上の約100格子四方に入る', () => {
    const corners = [
      gridPositionOf(64.1, -21.9), // レイキャビク
      gridPositionOf(38.7, -9.1), // リスボン
      gridPositionOf(35.2, 33.4), // ニコシア
      gridPositionOf(69.7, 30), // キルケネス
      gridPositionOf(55.75, 37.6), // モスクワ
    ];
    for (const { col, row } of corners) {
      expect(col).toBeGreaterThanOrEqual(0);
      expect(row).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(105);
      expect(row).toBeLessThan(105);
    }
  });
});

describe('陸と海の境界付近', () => {
  it('海の格子点のうち、まわり縦横0.5格子以内に陸があるものを、境界付近とする', () => {
    const isLand = (p: GridPoint) => p.col <= 10.5;
    expect(isNearLand({ col: 10, row: 5 }, isLand)).toBe(true);
    expect(isNearLand({ col: 11, row: 5 }, isLand)).toBe(true);
    expect(isNearLand({ col: 12, row: 5 }, isLand)).toBe(false);
    // 斜めの隅に陸があるときも、境界付近とする。
    const corner = (p: GridPoint) => p.col <= 10.5 && p.row <= 4.5;
    expect(isNearLand({ col: 11, row: 5 }, corner)).toBe(true);
  });
});

describe('格子の盤面の検証', () => {
  it('縦横の直線でつながり、陸の格子点にある盤面では、何も報告しない', () => {
    const b = board(
      [station('A', 10, 10), plain('x', 12, 10), plain('y', 12, 13), station('B', 15, 13)],
      [
        ['A', 'x'],
        ['x', 'y'],
        ['y', 'B'],
      ],
    );
    expect(codes(b)).toEqual([]);
  });

  it('格子の位置のないマスを報告する', () => {
    const b = board([station('A', 10, 10), { id: 'x', kind: 'plus', lat: 50, lon: 5 }], [['A', 'x']]);
    expect(codes(b)).toEqual(['missingGridPoint: x']);
  });

  it('格子の位置が整数でないマスを報告する', () => {
    const b = board([station('A', 10, 10), plain('x', 11.5, 10)], [['A', 'x']]);
    expect(codes(b)).toEqual(['missingGridPoint: x']);
  });

  it('斜めの接続を報告する', () => {
    const b = board([station('A', 10, 10), station('B', 11, 11)], [['A', 'B']]);
    expect(codes(b)).toEqual(['diagonalLink: A-B']);
  });

  it('同じ格子点にある2つのマスを報告する', () => {
    const b = board([station('A', 10, 10), plain('x', 10, 10), station('B', 10, 12)], [
      ['A', 'B'],
      ['x', 'B'],
    ]);
    expect(codes(b)).toEqual(['sharedGridPoint: x']);
  });

  it('接続の線が、ほかのマスの上を通るなら報告する', () => {
    const b = board([station('A', 10, 10), plain('x', 12, 10), station('B', 14, 10), station('C', 12, 12)], [
      ['A', 'B'],
      ['x', 'C'],
      ['C', 'B'],
    ]);
    // A–B の線は、x のある格子点(12, 10)を通る。
    expect(codes(b)).toContain('linkOverSquare: A-B');
  });

  it('縦の接続と横の接続が、マスのない所で交わるなら報告する', () => {
    const b = board(
      [station('A', 10, 12), station('B', 14, 12), station('C', 12, 10), station('D', 12, 14)],
      [
        ['A', 'B'],
        ['C', 'D'],
      ],
    );
    expect(codes(b)).toEqual(['crossingLinks: A-B/C-D']);
  });

  it('駅が実際の位置から1格子より離れた格子点にあるなら報告する', () => {
    const near = { ...latLonOfGridPoint({ col: 10.9, row: 9.2 }) };
    const far = { ...latLonOfGridPoint({ col: 21.5, row: 10 }) };
    const b = board([station('A', 10, 10, near), station('B', 20, 10, far)], [['A', 'B']]);
    expect(codes(b)).toEqual(['stationFarFromRealPosition: B']);
  });

  it('陸の路線のマスが海の格子点にあるなら報告する。航路だけのマスは海にあってよい', () => {
    const sea = (p: GridPoint) => p.col >= 20 && p.col <= 30;
    const b = board(
      [station('A', 10, 10, { port: true }), plain('x', 20, 10), plain('s', 25, 10), station('B', 35, 10, { port: true })],
      [
        ['A', 'x'],
        ['x', 's', true],
        ['s', 'B', true],
      ],
    );
    expect(codes(b, (p) => !sea(p))).toEqual(['offLand: x']);
  });

  it('海峡を鉄道のトンネルや橋で渡るマスと、小さな島の駅は、海の格子点にあってよい', () => {
    const sea = (p: GridPoint) => p.col >= 20 && p.col <= 30;
    const b = board(
      [station('A', 10, 10), plain('x', 20, 10, { crossing: true }), station('B', 25, 10, { island: true })],
      [
        ['A', 'x'],
        ['x', 'B'],
      ],
    );
    expect(codes(b, (p) => !sea(p))).toEqual([]);
  });

  it('駅が、陸と海の境界付近でない海の格子点にあるなら報告する', () => {
    const b = board([station('A', 10, 10), station('B', 13, 10)], [['A', 'B']]);
    expect(codes(b, (p) => p.col < 12)).toEqual(['offLand: B']);
  });

  it('陸と海の境界付近(まわり縦横0.5格子以内に陸がある)なら、駅は海の格子点にあってよい。駅以外のマスはだめ', () => {
    const coast = (p: GridPoint) => p.col < 11.8;
    expect(codes(board([station('A', 10, 10), station('B', 12, 10)], [['A', 'B']]), coast)).toEqual([]);
    const b = board(
      [station('A', 10, 10), plain('x', 12, 10), station('B', 12, 12)],
      [
        ['A', 'x'],
        ['x', 'B'],
      ],
    );
    expect(codes(b, (p) => coast(p) || p.row > 11)).toEqual(['offLand: x']);
  });
});
