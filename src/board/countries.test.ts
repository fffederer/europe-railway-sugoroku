import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from './bundled';
import { CAPITAL_STATION_IDS, countryOf } from './countries';

describe('国の一覧', () => {
  it.each([
    ['MC', 'モナコ', '🇲🇨'],
    ['VA', 'バチカン', '🇻🇦'],
    ['XK', 'コソボ', '🇽🇰'],
  ])('%s は %s で、国旗は %s', (code, nameKana, flag) => {
    expect(countryOf(code)).toEqual({ nameKana, flag });
  });

  it('一覧にない国コードは undefined', () => {
    expect(countryOf('JP')).toBeUndefined();
    expect(countryOf(undefined)).toBeUndefined();
  });

  it('同梱の盤面の国は、トルコのほかは、首都の駅を1つずつ持つ', () => {
    const stations = loadBundledBoard().squares.flatMap((s) => (s.kind === 'station' ? [s] : []));
    const capitals = stations.filter((s) => CAPITAL_STATION_IDS.has(s.id));
    expect(capitals).toHaveLength(CAPITAL_STATION_IDS.size);
    const countries = new Set(stations.map((s) => s.country));
    countries.delete('TR');
    expect(capitals.map((s) => s.country).sort()).toEqual([...countries].sort());
  });
});
