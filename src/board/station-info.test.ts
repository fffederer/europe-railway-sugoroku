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
});

describe('同梱の盤面のクイズ', () => {
  const stations = loadBundledBoard().squares.filter((s) => s.kind === 'station');

  it('クイズは、格子の盤面に切り替える前からある104駅にだけ、3問ずつ残っている(新しい駅はクイズの作り直しまで出題しない)', () => {
    const withQuizzes = stations.filter((s) => s.quizzes !== undefined);
    expect(withQuizzes.length).toBe(104);
    for (const station of withQuizzes) expect(station.quizzes, station.id).toHaveLength(3);
  });
});
