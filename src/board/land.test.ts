import type { GeometryCollection, Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';
import atlasJson from 'world-atlas/countries-50m.json?raw';
import { gridPositionOf } from './grid';
import { landTestOf } from './land';

const atlas = JSON.parse(atlasJson) as Topology<{ land: GeometryCollection; countries: GeometryCollection }>;
const isLand = landTestOf(atlas);
const nearestGridPoint = (lat: number, lon: number) => {
  const { col, row } = gridPositionOf(lat, lon);
  return { col: Math.round(col), row: Math.round(row) };
};

describe('陸の判定(表示に使う海岸線のデータ)', () => {
  it('内陸の都市の格子点は陸', () => {
    expect(isLand(nearestGridPoint(48.86, 2.35))).toBe(true); // パリ
    expect(isLand(nearestGridPoint(52.52, 13.4))).toBe(true); // ベルリン
    expect(isLand(nearestGridPoint(55.75, 37.6))).toBe(true); // モスクワ
  });

  it('沖合の格子点は海', () => {
    expect(isLand(nearestGridPoint(45.5, -4))).toBe(false); // ビスケー湾
    expect(isLand(nearestGridPoint(55, 4))).toBe(false); // 北海
    expect(isLand(nearestGridPoint(39, 5))).toBe(false); // 地中海(バレアレス諸島の東)
  });
});
