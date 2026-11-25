import './style.css';
import './board-dev.css';
import atlasUrl from 'world-atlas/countries-50m.json?url';
import { loadBundledBoard } from '../board/bundled';
import { checkDesign, type DesignCheckRow } from '../board/design-check';
import { measureDesign, metricGraphOf } from '../board/design-metrics';
import { latLonOfGridPoint, validateGridBoard, type GridPoint } from '../board/grid';
import { landTestOf, type LandAtlas } from '../board/land';
import type { Board } from '../board/types';
import { loadRegionalWorkingBoard, loadWorkingBoard, type WorkingBoardData } from '../board/working';
import { isGridBoard } from './board-layout';
import { createBoardMap } from './map';

/**
 * 作業用の盤面を、ゲームを始めずに見る開発用の画面(npm run dev で board-dev.html を開く)。
 * 地図には駅名・マスの種類(色と記号)・格子の線と番号を描き、右の欄に 02 の検証と設計ルールの数値を並べる。
 * 盤面は、生成スクリプトが地域のフォルダに書き出した board.json と、約1,000マスの負荷の確認用の盤面と、同梱の盤面から選ぶ。
 */

/** 盤面と、航路を足す前の地域の盤面で避けられない整合性の問題(行けないマス・航路のない港の駅)。 */
type Loaded = { board: Board; problems: string[] };
type Source = { label: string; load: () => Promise<Loaded> };

const withoutProblems = (board: Board): Loaded => ({ board, problems: [] });

const regionBoards = import.meta.glob<WorkingBoardData>('../../scripts/board-gen/regions/*/board.json', {
  import: 'default',
});
const regionInfo = import.meta.glob<{ title?: string }>('../../scripts/board-gen/regions/*/region.json', {
  import: 'default',
  eager: true,
});

const sources: Source[] = [
  ...Object.entries(regionBoards).map(([path, load]) => {
    const folder = path.split('/').at(-2) ?? path;
    const title = regionInfo[path.replace(/board\.json$/, 'region.json')]?.title;
    return {
      label: `作業用: ${title ?? folder}`,
      load: async () => {
        const { board, problems } = loadRegionalWorkingBoard(await load());
        return { board, problems: problems.map((p) => `${p.code}: ${p.subject}`) };
      },
    };
  }),
  { label: '負荷の確認: 約1,000マスの仮の盤面(海の上にも置く)', load: async () => withoutProblems(loadWorkingBoard(stressBoard())) },
  { label: '同梱の盤面(切り替え前の、今の形)', load: async () => withoutProblems(loadBundledBoard()) },
];

const root = document.getElementById('board-dev')!;
const bar = document.createElement('header');
bar.className = 'dev-bar';
const title = document.createElement('h1');
title.textContent = '作業用の盤面(開発用)';
const select = document.createElement('select');
sources.forEach((source, index) => select.append(new Option(source.label, String(index))));
const legend = document.createElement('div');
legend.className = 'dev-legend';
for (const [text, color] of [
  ['駅', '#ffffff'],
  ['プラスマス(+)', 'var(--plus)'],
  ['マイナスマス(−)', 'var(--minus)'],
  ['カードマス', 'var(--card)'],
  ['航路(破線)', 'var(--sea-route)'],
] as const) {
  const item = document.createElement('span');
  item.textContent = text;
  item.style.setProperty('--dot', color);
  legend.append(item);
}
// 検査の結果の欄を出す・隠すボタン。検査は重い(約1,000マスで PC でも約1秒、スマホでは数秒)ので、欄を開いたときに初めて計算する。
const reportButton = document.createElement('button');
reportButton.type = 'button';
reportButton.className = 'dev-report-button';
bar.append(title, select, reportButton, legend);
const mapPane = document.createElement('main');
mapPane.className = 'dev-map';
const report = document.createElement('aside');
report.className = 'dev-report';
root.append(bar, mapPane, report);

// ?board=番号 で盤面を、?center=マスの ID で中心にするマスを、?overview で全体図を、初めから選べる。
const params = new URLSearchParams(window.location.search);

// 陸の判定に使う海岸線のデータ。地図の表示と同じもの。格子の検証を初めてするときに読み込む。
let landTest: Promise<(point: GridPoint) => boolean> | null = null;
const loadLandTest = (): Promise<(point: GridPoint) => boolean> =>
  (landTest ??= fetch(atlasUrl)
    .then((response) => response.json() as Promise<LandAtlas>)
    .then(landTestOf));

// いま見ている盤面と、その検査の結果を欄に出したか。
let current: { board: Board; drawnIn: number; regionalProblems: string[]; reported: boolean } | null = null;
// 検査の結果の欄は、横に並べても地図が十分に広い画面でだけ、初めから開く。
let reportOpen = params.has('report') || (window.innerWidth >= 1100 && window.innerWidth > window.innerHeight);
const updateReport = (): void => {
  root.classList.toggle('is-report-open', reportOpen);
  reportButton.textContent = reportOpen ? '検査の結果を隠す' : '検査の結果を見る';
  reportButton.setAttribute('aria-expanded', String(reportOpen));
  if (reportOpen && current && !current.reported) {
    current.reported = true;
    void renderReport(current.board, current.drawnIn, current.regionalProblems);
  }
};
reportButton.addEventListener('click', () => {
  reportOpen = !reportOpen;
  updateReport();
});

const show = async (index: number): Promise<void> => {
  const source = sources[index]!;
  mapPane.replaceChildren('読み込み中…');
  report.replaceChildren();
  let board: Board;
  let regionalProblems: string[];
  try {
    ({ board, problems: regionalProblems } = await source.load());
  } catch (error) {
    mapPane.replaceChildren(error instanceof Error ? error.message : String(error));
    return;
  }
  const started = performance.now();
  const map = createBoardMap(board, { showGrid: true });
  mapPane.replaceChildren(map.svg, map.overviewButton);
  const drawnIn = performance.now() - started;
  const center = params.get('center');
  map.centerOn(center && board.squares.some((s) => s.id === center) ? center : board.startStationId);
  // 全体図の印の見本として、開始駅に社長を1人、目的地の印を置く。
  map.markOverview({
    destination: board.startStationId,
    presidents: [{ square: board.startStationId, color: '#1f6fa8', current: true }],
  });
  current = { board, drawnIn, regionalProblems, reported: false };
  updateReport();
};

async function renderReport(board: Board, drawnIn: number, regionalProblems: string[]): Promise<void> {
  const stations = board.squares.filter((s) => s.kind === 'station').length;
  const summary = section('盤面');
  summary.append(
    list([
      `駅 ${stations}・駅以外のマス ${board.squares.length - stations}・接続 ${board.links.length}(航路 ${board.links.filter((l) => l.sea).length})`,
      `地図を作るのにかかった時間: ${Math.round(drawnIn)} ms`,
    ]),
  );
  report.append(summary);

  const gridded = isGridBoard(board.squares);
  const validation = section('格子の検証(02)');
  if (gridded) {
    validation.append('計算中…');
    report.append(validation);
    const isLand = await loadLandTest();
    await nextFrame();
    // 計算を待つ間に別の盤面に切り替えたら、前の盤面の結果は出さない。
    if (current?.board !== board) return;
    const problems = [...regionalProblems, ...validateGridBoard(board, isLand).map((p) => `${p.code}: ${p.subject}`)];
    validation.replaceChildren(validation.firstChild!, problems.length === 0 ? '問題なし' : list(problems));
  } else {
    validation.append('同梱の盤面は格子点を持たないので、格子の検証をしない。');
    report.append(validation);
  }

  const design = section('設計ルールの数値(02 の検査)');
  design.append('計算中…');
  report.append(design);
  await nextFrame();
  if (current?.board !== board) return;
  const rows = checkDesign(measureDesign(metricGraphOf(board)));
  design.replaceChildren(design.firstChild!);
  const failed = rows.filter((r) => r.ok === false).length;
  design.append(`目標値から外れた項目: ${failed} / ${rows.filter((r) => r.ok !== undefined).length}`, designTable(rows));
}

/** 「計算中…」を画面に出してから重い計算に入れるよう、画面が描き直されるのを待つ。 */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

function section(heading: string): HTMLElement {
  const element = document.createElement('section');
  const h2 = document.createElement('h2');
  h2.textContent = heading;
  element.append(h2);
  return element;
}

function list(items: string[]): HTMLUListElement {
  const ul = document.createElement('ul');
  for (const text of items) {
    const li = document.createElement('li');
    li.textContent = text;
    ul.append(li);
  }
  return ul;
}

function designTable(rows: DesignCheckRow[]): HTMLTableElement {
  const table = document.createElement('table');
  const head = table.createTHead().insertRow();
  for (const text of ['章', '項目', '値', '目標値', '判定']) {
    const th = document.createElement('th');
    th.textContent = text;
    head.append(th);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    if (row.ok === false) tr.className = 'is-ng';
    for (const text of [row.section, row.item, row.shown, row.target, row.ok === undefined ? '−' : row.ok ? '✓' : '✗']) {
      tr.insertCell().textContent = text;
    }
  }
  return table;
}

/**
 * 負荷の確認用の盤面: ヨーロッパの範囲の格子に、約1,000マス(うち約3分の1が駅)を縦横に並べたもの。
 * スマホで拡大・縮小・スクロールが引っかからないかを確かめるためのもので、陸かどうかは考えない。
 */
function stressBoard(): WorkingBoardData {
  const data: WorkingBoardData = { startStationId: '', stations: [], squares: [], links: [] };
  const kinds = ['plus', 'minus', 'card'] as const;
  const idAt = (col: number, row: number) => `s-${col}-${row}`;
  const rows = Array.from({ length: 23 }, (_, i) => 10 + i * 4);
  const cols = Array.from({ length: 42 }, (_, j) => 4 + j * 2);
  for (const row of rows) {
    cols.forEach((col, j) => {
      const id = idAt(col, row);
      if ((j + row) % 3 === 0) {
        const name = `駅${col}-${row}`;
        data.stations.push({ id, col, row, nameKana: name, nameEn: `Station ${col}-${row}`, ...latLonOfGridPoint({ col, row }) });
      } else {
        data.squares.push({ id, col, row, kind: kinds[(j + row) % 3 === 1 ? (j % 2) : 2]! });
      }
      if (j > 0) data.links.push({ a: idAt(cols[j - 1]!, row), b: id });
    });
  }
  // 縦の線は、8格子おきの列でつなぐ。
  for (let i = 1; i < rows.length; i++) {
    for (const col of cols.filter((_, j) => j % 4 === 0)) data.links.push({ a: idAt(col, rows[i - 1]!), b: idAt(col, rows[i]!) });
  }
  // 小さな島の駅(格子点が海にあり、島の絵を大きく描く)の見本。海岸線のデータに載らないヘルゴラント島。
  data.stations.push({
    id: 'helgoland',
    col: 41,
    row: 49,
    nameKana: 'ヘルゴラント',
    nameEn: 'Heligoland',
    lat: 54.18,
    lon: 7.885,
    island: true,
  });
  data.links.push({ a: 'helgoland', b: idAt(40, 50) });
  // 海岸線のデータに載っている小さな島の駅の見本。マルタ島のバレッタ。
  data.stations.push({
    id: 'valletta',
    col: 54,
    row: 100,
    nameKana: 'バレッタ',
    nameEn: 'Valletta',
    lat: 35.8989,
    lon: 14.5146,
    island: true,
  });
  data.links.push({ a: 'valletta', b: idAt(54, 98) });
  data.startStationId = data.stations[0]!.id;
  return data;
}

const first = Math.min(Math.max(Number(params.get('board') ?? 0) || 0, 0), sources.length - 1);
select.value = String(first);
select.addEventListener('change', () => void show(Number(select.value)));
void show(first).then(() => {
  if (params.has('overview')) mapPane.querySelector<HTMLButtonElement>('.overview-button')?.click();
});
