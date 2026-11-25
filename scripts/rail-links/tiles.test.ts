import { describe, expect, it } from 'vitest';
import { tilesAround, tilesNear } from './tiles';

const keys = (tiles: { south: number; west: number }[]) => tiles.map((t) => `${t.south},${t.west}`);

describe('tilesNear', () => {
  it('駅を余白つきで囲む範囲にかかる、2度の格子に合わせたタイルだけを返す', () => {
    // 北緯49度・東経3度の駅は、余白0.5度でも 48〜50度・2〜4度のタイルに収まる。
    expect(keys(tilesNear([{ lat: 49, lon: 3 }], 0.5))).toEqual(['48,2']);
  });

  it('余白がタイルの縁をまたぐと、隣のタイルも含める', () => {
    expect(keys(tilesNear([{ lat: 49.8, lon: 3.8 }], 0.5))).toEqual(['48,2', '48,4', '50,2', '50,4']);
  });

  it('離れた駅どうしの間の、どの駅の近くでもないタイルは含めない', () => {
    const tiles = keys(tilesNear([{ lat: 49, lon: -21 }, { lat: 49, lon: 3 }], 0.5));
    expect(tiles).toEqual(['48,-22', '48,2']);
  });

  it('西経・南の縁でも、タイルを2度の格子に合わせる', () => {
    expect(keys(tilesNear([{ lat: 64.1, lon: -21.9 }], 0.5))).toEqual(['62,-24', '62,-22', '64,-24', '64,-22']);
  });

  it('同じタイルを2度返さず、南から北、西から東の順に並べる', () => {
    const tiles = tilesNear([{ lat: 51, lon: 5 }, { lat: 49, lon: 3 }, { lat: 49.1, lon: 3.1 }], 0.5);
    expect(keys(tiles)).toEqual(['48,2', '50,4']);
    expect(tiles[0]).toEqual({ south: 48, west: 2, north: 50, east: 4 });
  });
});

describe('tilesAround', () => {
  it('駅すべてを余白つきで囲む1つの長方形を、2度の格子に合わせたタイルに分ける(駅のない間のタイルも含む)', () => {
    const tiles = keys(tilesAround([{ lat: 49, lon: -21 }, { lat: 49, lon: 3 }], 0.5));
    expect(tiles).toHaveLength(13);
    expect(tiles[0]).toBe('48,-22');
    expect(tiles).toContain('48,-10');
    expect(tiles.at(-1)).toBe('48,2');
  });
});

