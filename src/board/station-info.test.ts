import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from './bundled';
import { bundledInfoOf } from './station-info';
import type { WorkingStation } from './working';

/** 地域ごとの作業用の盤面の駅(生成スクリプトの入力)。 */
function regionStations(region: string): WorkingStation[] {
  const url = new URL(`../../scripts/board-gen/regions/${region}/stations.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf-8')) as WorkingStation[];
}

const bundledIds = new Set(loadBundledBoard().squares.map((s) => s.id));

describe.each(['fr-benelux-british-isles', 'germany-alps-central', 'iberia-italy-greece', 'nordic-baltic', 'east-balkans-russia', 'europe'])('作業用の盤面の駅の解説: %s', (region) => {
  const stations = regionStations(region);

  it('どの駅にも、人口・一言の解説・歴史上の出来事がある', () => {
    for (const station of stations) {
      const { info } = bundledInfoOf(station.id);
      expect(info, station.id).toBeDefined();
      expect(info!.population, station.id).toBeGreaterThan(0);
      expect(info!.description, station.id).not.toBe('');
      expect(info!.history, station.id).not.toBe('');
    }
  });

  it('同梱の盤面にない新しい駅は、クイズの作り直しまで出題しない(クイズを持たない)', () => {
    const added = stations.filter((s) => !bundledIds.has(s.id));
    expect(added.length).toBeGreaterThan(0);
    for (const station of added) expect(bundledInfoOf(station.id).quizzes, station.id).toBeUndefined();
  });
});
