/// <reference types="vite/client" />
import tableText from './properties.tsv?raw';
import { bundledPropertiesOf } from './properties';
import { parsePropertyTable, propertiesByStation, type PropertyRow } from './property-table';
import type { Property, SquareId } from './types';

/**
 * 格子の盤面の物件: 同梱の物件データの表(properties.tsv)から読む。
 * 作り方のルールは docs/EUsugoroku_property_rules.md。
 * 旧盤面(格子の盤面に切り替える前の同梱の盤面)は、切り替えまで properties.ts の物件のまま動く。
 */

function loadRows(): PropertyRow[] {
  const result = parsePropertyTable(tableText);
  if (!result.ok) {
    const list = result.problems.map((p) => `${p.line}行目の${p.column}: ${p.message}`).join(' / ');
    throw new Error(`物件データの表(properties.tsv)に問題があります: ${list}`);
  }
  return result.rows;
}

/** 同梱の物件データの表の行。 */
export const GRID_PROPERTY_ROWS: readonly PropertyRow[] = loadRows();

const GRID_PROPERTIES = propertiesByStation(GRID_PROPERTY_ROWS);

/**
 * 駅の物件。表 table にある駅は、表の物件を持つ。
 * 表にまだない駅は、地域の物件を作り直す(課題 property-rework 03〜07)まで、旧盤面の物件を持つ(なければ空)。
 */
export function stationPropertiesOf(table: ReadonlyMap<SquareId, Property[]>, station: SquareId): Property[] {
  const properties = table.get(station);
  return properties ? properties.map((p) => ({ ...p, tags: p.tags && [...p.tags] })) : bundledPropertiesOf(station);
}

/** 格子の盤面の駅の物件(同梱の物件データの表から)。 */
export function gridPropertiesOf(station: SquareId): Property[] {
  return stationPropertiesOf(GRID_PROPERTIES, station);
}
