import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GRID_PROPERTY_ROWS, gridPropertiesOf, stationPropertiesOf } from './grid-properties';
import { bundledPropertiesOf } from './properties';
import { propertyRuleProblems } from './property-rules';
import { parsePropertyTable, propertiesByStation, PROPERTY_TABLE_HEADER } from './property-table';
import { FAMES, PROPERTY_TAGS } from './types';
import type { WorkingBoardData } from './working';

describe('同梱の物件データの表(格子の盤面用)', () => {
  it('表として読める(タグは一覧にあり、知名度は1〜5)', () => {
    for (const row of GRID_PROPERTY_ROWS) {
      expect(row.tags.every((tag) => PROPERTY_TAGS.includes(tag)), row.name).toBe(true);
      expect(FAMES.includes(row.fame), row.name).toBe(true);
    }
  });

  it('破ってはいけないルール(価格の刻み・収益率の段・駅の件数3/5/8・0%とマイナスが10件以下)を守る', () => {
    expect(propertyRuleProblems(GRID_PROPERTY_ROWS)).toEqual([]);
  });

  it('駅の ID は、格子の盤面(全体)の駅のもの', () => {
    const board = JSON.parse(
      readFileSync(new URL('../../scripts/board-gen/regions/europe/board.json', import.meta.url), 'utf8'),
    ) as WorkingBoardData;
    const ids = new Set(board.stations.map((s) => s.id));
    expect(GRID_PROPERTY_ROWS.map((r) => r.station).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('駅の中は、価格の安い順・同じ価格なら収益率の低い順に並ぶ', () => {
    for (const station of new Set(GRID_PROPERTY_ROWS.map((r) => r.station))) {
      const properties = gridPropertiesOf(station);
      properties.slice(1).forEach((p, i) => {
        const before = properties[i]!;
        expect(before.price < p.price || (before.price === p.price && before.ratePercent <= p.ratePercent), p.id).toBe(true);
      });
    }
  });
});

describe('格子の盤面の駅の物件', () => {
  const result = parsePropertyTable(`${PROPERTY_TABLE_HEADER}\nparis\tバゲットの店\t食品\t\t5\t1000\t100\t3\t\t\t\tフランスのパン。\n`);
  if (!result.ok) throw new Error('表が読めない');
  const table = propertiesByStation(result.rows);

  it('表にある駅は、表の物件を持つ', () => {
    expect(stationPropertiesOf(table, 'paris').map((p) => [p.id, p.name])).toEqual([
      ['paris-1', 'バゲットの店'],
      ['paris-2', 'バゲットの店'],
      ['paris-3', 'バゲットの店'],
    ]);
  });

  it('表にまだない駅は、地域の物件を作り直すまで、旧盤面の物件を持つ', () => {
    expect(stationPropertiesOf(table, 'london')).toEqual(bundledPropertiesOf('london'));
    expect(stationPropertiesOf(table, 'nowhere')).toEqual([]);
  });
});
