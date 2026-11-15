import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from './bundled';
import { INDUSTRIES, neighborsOf, type Board, type Property, type Square } from './types';
import { monthly } from './testing';
import { validateBoard } from './validate';

const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 48,
  lon: 2,
  nameKana: id,
  nameEn: id,
  properties: [],
});

/** A - B - C の、問題のない小さな盤面。 */
const sound: Board = {
  startStationId: 'A',
  squares: [station('A'), { id: 'B', kind: 'plus', lat: 48, lon: 3 }, station('C')],
  links: [
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
  ],
  squareAmounts: {
    plus: monthly(() => [1_000_000, 2_000_000]),
    minus: monthly(() => [1_000_000]),
    yearlyGrowth: 0.25,
  },
};

describe('盤面の整合性検証', () => {
  it('問題のない盤面では、何も報告しない', () => {
    expect(validateBoard(sound)).toEqual([]);
  });

  it('開始駅から到達できないマスを報告する', () => {
    const board: Board = { ...sound, squares: [...sound.squares, station('Z')] };
    expect(validateBoard(board)).toEqual([{ code: 'unreachableSquare', subject: 'Z' }]);
  });

  it('路線が存在しないマスを参照していると報告する', () => {
    const board: Board = { ...sound, links: [...sound.links, { a: 'C', b: 'X' }] };
    expect(validateBoard(board)).toEqual([{ code: 'unknownSquareInLink', subject: 'C-X' }]);
  });

  it('開始駅が盤面にないと報告する', () => {
    const board: Board = { ...sound, startStationId: 'X' };
    expect(validateBoard(board)).toContainEqual({ code: 'unknownStartStation', subject: 'X' });
  });

  it('開始駅が駅でないと報告する', () => {
    const board: Board = { ...sound, startStationId: 'B' };
    expect(validateBoard(board)).toEqual([{ code: 'startIsNotStation', subject: 'B' }]);
  });

  it('駅が2つに満たないと報告する(目的地にできる駅がない)', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'C' ? { id: 'C', kind: 'minus', lat: 48, lon: 4 } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'tooFewStations', subject: 'stations' }]);
  });

  it('同じ ID のマスが2つあると報告する', () => {
    const board: Board = { ...sound, squares: [...sound.squares, station('C')] };
    expect(validateBoard(board)).toEqual([{ code: 'duplicateSquareId', subject: 'C' }]);
  });

  it('同じマスどうしをつなぐ路線や、重複した路線を報告する', () => {
    const board: Board = {
      ...sound,
      links: [...sound.links, { a: 'A', b: 'A' }, { a: 'B', b: 'A' }],
    };
    expect(validateBoard(board)).toEqual([
      { code: 'selfLink', subject: 'A-A' },
      { code: 'duplicateLink', subject: 'B-A' },
    ]);
  });

  it('カタカナ名か英語名が欠けた駅を報告する', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'C' ? { ...station('C'), nameEn: '' } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'missingStationName', subject: 'C' }]);
  });

  it('緯度経度が範囲外のマスを報告する', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) => (s.id === 'B' ? { ...s, lat: 123 } : s)),
    };
    expect(validateBoard(board)).toEqual([{ code: 'coordinateOutOfRange', subject: 'B' }]);
  });

  it('金額の候補がない月や、1万円に満たない金額を報告する', () => {
    const { squareAmounts } = sound;
    const board: Board = {
      ...sound,
      squareAmounts: {
        ...squareAmounts,
        plus: { ...squareAmounts.plus, 7: [] },
        minus: { ...squareAmounts.minus, 1: [1_000_000, -500_000], 2: [9_999] },
      },
    };
    expect(validateBoard(board)).toEqual([
      { code: 'invalidSquareAmount', subject: 'plus-7' },
      { code: 'invalidSquareAmount', subject: 'minus-1' },
      { code: 'invalidSquareAmount', subject: 'minus-2' },
    ]);
  });

  it('年数の補正値が上がる幅が負だと報告する', () => {
    const board: Board = {
      ...sound,
      squareAmounts: { ...sound.squareAmounts, yearlyGrowth: -0.1 },
    };
    expect(validateBoard(board)).toEqual([
      { code: 'invalidYearlyGrowth', subject: 'yearlyGrowth' },
    ]);
  });
});

describe('物件の検証', () => {
  const property: Property = {
    id: 'a1',
    name: 'パン屋',
    industry: 'food',
    price: 10_000_000,
    ratePercent: 50,
    description: 'パンを売る。',
    source: 'https://example.org/bakery',
  };
  /** 駅 A が properties を持つ盤面。 */
  const withProperties = (...properties: Property[]): Board => ({
    ...sound,
    squares: sound.squares.map((s) => (s.id === 'A' ? { ...station('A'), properties } : s)),
  });

  it('問題のない物件では、何も報告しない', () => {
    expect(validateBoard(withProperties(property, { ...property, id: 'a2', ratePercent: 0 }))).toEqual(
      [],
    );
  });

  it('同じ ID の物件が2つあると報告する(別の駅の物件どうしでも)', () => {
    const board: Board = {
      ...sound,
      squares: sound.squares.map((s) =>
        s.kind === 'station' ? { ...s, properties: [property] } : s,
      ),
    };
    expect(validateBoard(board)).toEqual([{ code: 'duplicatePropertyId', subject: 'a1' }]);
  });

  it('名称・解説・出典のどれかが空の物件を報告する', () => {
    for (const field of ['name', 'description', 'source'] as const) {
      expect(validateBoard(withProperties({ ...property, [field]: ' ' }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('ID が空の物件を報告する', () => {
    expect(validateBoard(withProperties({ ...property, id: '' }))).toEqual([
      { code: 'invalidProperty', subject: '' },
    ]);
  });

  it('価格が万円単位の正の金額でない物件を報告する', () => {
    for (const price of [0, -10_000_000, 15_000, Number.NaN]) {
      expect(validateBoard(withProperties({ ...property, price }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('収益率が 0 以上の整数でない物件を報告する', () => {
    for (const ratePercent of [-10, 2.5, Number.NaN, Infinity]) {
      expect(validateBoard(withProperties({ ...property, ratePercent }))).toEqual([
        { code: 'invalidProperty', subject: 'a1' },
      ]);
    }
  });

  it('業種が5区分のどれでもない物件を報告する', () => {
    const board = withProperties({ ...property, industry: 'mining' as Property['industry'] });
    expect(validateBoard(board)).toEqual([{ code: 'invalidProperty', subject: 'a1' }]);
  });
});

describe('同梱の盤面データ', () => {
  const board = loadBundledBoard();
  const stations = board.squares.filter((s) => s.kind === 'station');

  it('整合性の問題がない(全マスが開始駅から到達可能、参照切れなし)', () => {
    expect(validateBoard(board)).toEqual([]);
  });

  it('開始駅はパリ', () => {
    const start = stations.find((s) => s.id === board.startStationId);
    expect(start).toMatchObject({ nameKana: 'パリ', nameEn: 'Paris' });
  });

  it('駅は10ほどあり、駅の間に駅以外のマスがある', () => {
    expect(stations.length).toBeGreaterThanOrEqual(8);
    expect(stations.length).toBeLessThanOrEqual(12);
    expect(board.squares.length).toBeGreaterThan(stations.length);
  });

  it('どの駅にも、名称・解説・出典のある物件が3〜8件ある', () => {
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      expect(station.properties.length, station.id).toBeGreaterThanOrEqual(3);
      expect(station.properties.length, station.id).toBeLessThanOrEqual(8);
      for (const property of station.properties) {
        expect(property.name, property.id).not.toBe('');
        expect(property.description, property.id).not.toBe('');
        expect(property.source, property.id).toMatch(/^https:\/\//);
      }
    }
  });

  it('どの駅にも、初期所持金の1000万円で買える物件がある', () => {
    for (const station of stations) {
      if (station.kind !== 'station') continue;
      const cheapest = Math.min(...station.properties.map((p) => p.price));
      expect(cheapest, station.id).toBeLessThanOrEqual(10_000_000);
    }
  });

  it('物件の業種は、5区分のすべてが使われている', () => {
    const used = new Set(
      stations.flatMap((s) => (s.kind === 'station' ? s.properties.map((p) => p.industry) : [])),
    );
    expect([...used].sort()).toEqual([...INDUSTRIES].sort());
  });

  it('行き止まりと分岐と環状の路線を含む', () => {
    const degrees = board.squares.map((s) => neighborsOf(board, s.id).length);
    expect(degrees.some((d) => d === 1)).toBe(true);
    expect(degrees.some((d) => d >= 3)).toBe(true);
    // 連結なグラフで、路線の数がマスの数以上なら、環状の路線が必ずある。
    expect(board.links.length).toBeGreaterThanOrEqual(board.squares.length);
  });

  it('プラスマスの金額は夏に大きく、マイナスマスの金額は冬に大きい', () => {
    const { plus, minus } = board.squareAmounts;
    const average = (amounts: number[]): number =>
      amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
    const summer = [6, 7, 8] as const;
    const winter = [12, 1, 2] as const;
    for (const s of summer) {
      for (const w of winter) {
        expect(average(plus[s])).toBeGreaterThan(average(plus[w]));
        expect(average(minus[w])).toBeGreaterThan(average(minus[s]));
      }
    }
  });

  it('年数の補正値は毎年上がる', () => {
    expect(board.squareAmounts.yearlyGrowth).toBeGreaterThan(0);
  });
});
