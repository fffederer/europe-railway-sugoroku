import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from './bundled';
import { neighborsOf, type Board, type Square } from './types';
import { validateBoard } from './validate';

const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 48,
  lon: 2,
  nameKana: id,
  nameEn: id,
});

/** A - B - C の、問題のない小さな盤面。 */
const sound: Board = {
  startStationId: 'A',
  squares: [station('A'), { id: 'B', kind: 'plus', lat: 48, lon: 3 }, station('C')],
  links: [
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
  ],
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

  it('行き止まりと分岐と環状の路線を含む', () => {
    const degrees = board.squares.map((s) => neighborsOf(board, s.id).length);
    expect(degrees.some((d) => d === 1)).toBe(true);
    expect(degrees.some((d) => d >= 3)).toBe(true);
    // 連結なグラフで、路線の数がマスの数以上なら、環状の路線が必ずある。
    expect(board.links.length).toBeGreaterThanOrEqual(board.squares.length);
  });
});
