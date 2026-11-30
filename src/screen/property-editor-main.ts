import './property-editor.css';
import { countryOf } from '../board/countries';
import { PROPERTY_TABLE_ENDPOINT, sheetRowsOf } from '../edit/property-sheet';
import { createPropertyEditor, type EditorStation } from './property-editor';

/**
 * 物件の表の編集画面(開発用)のページ。npm run dev で property-editor.html を開く。
 * 物件データの表は開発用サーバーの口(vite.config.ts)から読み書きし、駅の一覧は格子の盤面の地域ごとの駅(stations.json)から作る。
 */

type RegionStation = { id: string; nameKana: string; country?: string };

const stationFiles = import.meta.glob<RegionStation[]>('../../scripts/board-gen/regions/*/stations.json', {
  import: 'default',
  eager: true,
});
const regionFiles = import.meta.glob<{ title?: string }>('../../scripts/board-gen/regions/*/region.json', {
  import: 'default',
  eager: true,
});

/** 試しの盤面の駅は、格子の盤面の駅と重なるので使わない。 */
const IGNORED_REGIONS = new Set(['benelux-trial']);

function gridStations(): EditorStation[] {
  const stations: EditorStation[] = [];
  for (const [path, list] of Object.entries(stationFiles)) {
    const folder = path.split('/').at(-2) ?? path;
    if (IGNORED_REGIONS.has(folder)) continue;
    const region = regionFiles[path.replace(/stations\.json$/, 'region.json')]?.title ?? folder;
    for (const station of list) {
      stations.push({ id: station.id, nameKana: station.nameKana, country: countryOf(station.country)?.nameKana ?? '', region });
    }
  }
  return stations;
}

async function save(text: string): Promise<string> {
  const response = await fetch(PROPERTY_TABLE_ENDPOINT, {
    method: 'PUT',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: text,
  });
  const message = await response.text();
  if (!response.ok) throw new Error(message);
  return message;
}

async function start(root: HTMLElement): Promise<void> {
  const response = await fetch(PROPERTY_TABLE_ENDPOINT);
  if (!response.ok) throw new Error(`物件データの表を読めませんでした(開発用サーバーで開いていますか): ${response.status}`);
  const loaded = sheetRowsOf(await response.text());
  if (!loaded.ok) throw new Error(loaded.message);
  root.replaceChildren(createPropertyEditor({ stations: gridStations(), rows: loaded.rows, save }));
}

const root = document.getElementById('property-editor');
if (root) {
  start(root).catch((error: unknown) => {
    root.textContent = error instanceof Error ? error.message : String(error);
  });
}
