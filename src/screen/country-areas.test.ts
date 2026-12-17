import { readFileSync } from 'node:fs';
import { geoContains } from 'd3-geo';
import { mesh, neighbors } from 'topojson-client';
import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { atlasName, COUNTRY_AREAS, countryFontSize, countryShapes, shapeOf, type CountryAtlas } from './country-areas';

const atlas = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8')) as CountryAtlas;
const shapes = countryShapes(atlas);
const nameAt = (lat: number, lon: number): string[] =>
  shapes.geometries
    .filter((shape) => geoContains(shapeOf(atlas, shape) as never, [lon, lat]))
    .map(atlasName);

describe('国の塗り分け', () => {
  it('盤面の駅のある国は、すべて地図データの国と結びつき、塗る色がある', () => {
    const names = new Set(shapes.geometries.map(atlasName));
    const codes = new Set(loadBundledBoard().squares.flatMap((s) => (s.kind === 'station' ? [s.country!] : [])));
    for (const code of codes) expect(names, code).toContain(COUNTRY_AREAS[code as keyof typeof COUNTRY_AREAS]?.atlas);
  });

  it('隣り合う国は、別の色で塗る', () => {
    const colors = new Map(Object.values(COUNTRY_AREAS).map((area) => [area.atlas, area.color]));
    const names = shapes.geometries.map(atlasName);
    neighbors(shapes.geometries as never).forEach((others, i) => {
      for (const j of others) {
        const color = colors.get(names[i]!);
        if (color !== undefined) expect(colors.get(names[j]!), `${names[i]} と ${names[j]}`).not.toBe(color);
      }
    });
  });

  it('帰属に争いのある地域は、日本政府の立場に合わせる', () => {
    expect(nameAt(44.95, 34.1)).toEqual(['Ukraine']); // クリミア
    expect(nameAt(35.3, 33.6)).toEqual(['Cyprus']); // 北キプロス
    expect(nameAt(42.66, 21.17)).toEqual(['Kosovo']);
    expect(nameAt(55.75, 37.6)).toEqual(['Russia']);
  });

  it('移した地域と、移した先の国の間には、国境の線を引かない', () => {
    const borders = mesh(atlas, shapes, (a, b) => a !== b).coordinates.flat();
    // クリミアの付け根(ペレコープ地峡)と、キプロス島。
    const inside = ([lon, lat]: number[], west: number, south: number, east: number, north: number): boolean =>
      lon! > west && lon! < east && lat! > south && lat! < north;
    expect(borders.filter((p) => inside(p, 33.3, 45.6, 35, 46.3))).toEqual([]);
    expect(borders.filter((p) => inside(p, 32, 34.8, 35, 35.8))).toEqual([]);
  });
});

describe('国名の文字の大きさ', () => {
  it('大きな国ほど大きく、全体図では小さな国の名前を描かない', () => {
    expect(countryFontSize('フランス', 2000, 1, false)).toBeGreaterThan(countryFontSize('スイス', 100, 1, false)!);
    expect(countryFontSize('モナコ', 2, 0.1, true)).toBeNull();
    expect(countryFontSize('モナコ', 12, 1, false)).toBe(14);
  });
});
