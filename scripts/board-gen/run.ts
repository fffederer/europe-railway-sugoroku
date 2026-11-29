// 地域ごとの入力から作業用の盤面を作り、画像と、02 の検証・検査スクリプトの結果を一緒に書き出す。
//
//   npx vite-node scripts/board-gen/run.ts <地域のフォルダ> [--seed 数]
//
// 地域のフォルダの入力:
//   region.json    { "title": 名前, "startStationId": 開始駅, "seed": 乱数の種,
//                    "include": まとめる地域のフォルダ(このフォルダからの相対パス。盤面全体を作るとき),
//                    "cardShops": カード売り場の駅(include を使うとき),
//                    "reroute": 土台から外して引き直す駅間([a, b] の配列。include を使うとき。盤面全体の manual.json で経路を直す駅間) }
//                  include があれば、その地域の盤面(board.json)をつなげて土台にし、このフォルダの入力
//                  (地域の境目をまたぐ線・航路など)だけを土台の上に足す(merge.ts。港の印は航路の端の駅にだけ付ける)。
//                  このフォルダの stations.json・links.json はなくてよい。地域を直したら、先に地域の盤面を作り直す。
//   stations.json  駅の一覧(緯度経度。StationInput の配列)
//   links.json     駅のつながり(01 の方法で求めた駅の組。{ a, b } の配列。ほかの項目は参考で、使わない)
//   manual.json    手で書いた指定(なくてよい。ManualSpec。人の判断で直した所で、作り直しても残る)
// 書き出すもの(同じフォルダ):
//   board.json     作業用の盤面(WorkingBoardData)
//   board.svg      盤面の画像(実地図と格子の上に描いたもの)
//   report.md      生成の報告(利用者に判断を仰ぐ項目)と、検証・設計ルールの数値の表
//   design-comparison.md  設計ルールの目標値と、この盤面・まとめた地域の盤面の数値を並べた表(include を使うとき)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gridPositionOf } from '../../src/board/grid';
import { checkWorkingBoard, formatBoardCheck, loadLandTest, readMapAtlas } from '../board-check/working-check';
import { generateBoard, type GenerateInput, type GenerationReport, type LinkInput, type ManualSpec, type StationInput } from './generate';
import type { WorkingBoardData } from '../../src/board/working';
import { checkDesign } from '../../src/board/design-check';
import { measureDesign } from '../../src/board/design-metrics';
import { formatDesignComparison, type DesignColumn } from './compare';
import { mergeRegions, type RegionInput } from './merge';
import { renderBoardSvg, type MapAtlas } from './render-svg';

type RegionConfig = { title: string; startStationId: string; seed: number; include?: string[]; cardShops?: string[]; reroute?: [string, string][] };

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

function main(): void {
  const args = process.argv.slice(2);
  const dir = args[0];
  if (!dir) throw new Error('地域のフォルダを指定してください(例: scripts/board-gen/regions/benelux-trial)');
  const seedIndex = args.indexOf('--seed');
  const config = readJson<RegionConfig>(join(dir, 'region.json'));
  const seed = seedIndex >= 0 ? Number(args[seedIndex + 1]) : config.seed;
  if (!Number.isInteger(seed)) throw new Error(`乱数の種は整数で指定してください(${args[seedIndex + 1] ?? config.seed})`);
  const own = readRegion(dir);
  const { stations, links, manual, base, rerouted } = config.include
    ? mergeRegions(
        config.include.map((sub) => ({
          stations: readRegion(join(dir, sub)).stations,
          board: readJson<WorkingBoardData>(join(dir, sub, 'board.json')),
        })),
        own,
        config.cardShops,
        config.reroute,
      )
    : { ...own, base: undefined, rerouted: undefined };
  const input: GenerateInput = { startStationId: config.startStationId, seed, stations, links, manual, base };

  const isLand = loadLandTest();
  const { data, report } = generateBoard(input, isLand);
  const check = checkWorkingBoard(data, isLand);

  writeFileSync(join(dir, 'board.json'), `${JSON.stringify(data, null, 1)}\n`);
  const svg = renderBoardSvg(data, readMapAtlas<MapAtlas>(), `${config.title}(乱数の種 ${seed})`, {
    stationIssues: report.stationIssues.map((i) => i.id),
    unroutedLinks: report.unroutedLinks.map((l) => [l.a, l.b]),
  });
  writeFileSync(join(dir, 'board.svg'), svg);

  const lines = [
    `# 盤面の生成: ${config.title}`,
    '',
    `乱数の種: ${seed}。入力: 駅 ${input.stations.length}、駅のつながり ${input.links.length}(手で足す線 ${input.manual?.addLinks?.length ?? 0}、減らす線 ${input.manual?.removeLinks?.length ?? 0}、色マスで分岐する線 ${input.manual?.branchLinks?.length ?? 0})。`,
    `盤面: 駅 ${data.stations.length}、駅以外のマス ${data.squares.length}(目標 ${report.colorSquares.target})、接続 ${data.links.length}。画像は board.svg。`,
    '',
    ...(rerouted ? formatRerouted(rerouted, stations, manual?.removeLinks ?? []) : []),
    ...formatGeneration(report, input),
    ...formatBoardCheck(check),
  ];
  writeFileSync(join(dir, 'report.md'), `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
  if (config.include) {
    const designOf = (board: WorkingBoardData) => checkDesign(measureDesign(checkWorkingBoard(board, isLand).graph));
    const columns: DesignColumn[] = [
      { title: config.title, rows: designOf(data) },
      ...config.include.map((sub) => ({
        title: readJson<RegionConfig>(join(dir, sub, 'region.json')).title,
        rows: designOf(readJson<WorkingBoardData>(join(dir, sub, 'board.json'))),
      })),
    ];
    const comparison = [
      `# 設計ルールの数値の比較: ${config.title}`,
      '',
      '設計ルール(docs/EUmap_design_rule.md)の目標値と、この盤面・まとめた地域の盤面の数値を並べた表。目標値から外れた値は太字にして ✗ を付けた。',
      'run.ts で盤面を作り直すたびに書き直す。',
      '',
      formatDesignComparison(columns),
    ];
    writeFileSync(join(dir, 'design-comparison.md'), `${comparison.join('\n')}\n`);
  }
  if (check.problems.length > 0) process.exitCode = 1;
}

/** 地域のフォルダの入力。ないファイルは空として読む。 */
function readRegion(dir: string): RegionInput {
  const optional = <T>(file: string, empty: T): T => (existsSync(join(dir, file)) ? readJson<T>(join(dir, file)) : empty);
  return {
    stations: optional<StationInput[]>('stations.json', []),
    links: optional<LinkInput[]>('links.json', []).map(({ a, b }) => ({ a, b })),
    manual: optional<ManualSpec>('manual.json', {}),
  };
}

/** 地域の盤面どうしが重なったので、土台から外して引き直した駅間。 */
function formatRerouted(rerouted: [string, string][], stations: StationInput[], removed: [string, string][]): string[] {
  const name = new Map(stations.map((s) => [s.id, s.nameKana]));
  const removedKeys = new Set(removed.map(([a, b]) => [a, b].sort().join('|')));
  const mark = (a: string, b: string) => (removedKeys.has([a, b].sort().join('|')) ? '(手で減らした)' : '');
  return [
    `## 地域の盤面の重なりなどで引き直した駅間(${rerouted.length})`,
    '',
    '地域ごとの盤面は別々に作ったので、境目でほかの地域のマスや接続と重なる駅間がある。土台から外し、ほかの線と一緒に引き直した。region.json の reroute で指定した駅間も含む。',
    '',
    rerouted.length === 0 ? 'なし' : rerouted.map(([a, b]) => `${name.get(a) ?? a}–${name.get(b) ?? b}${mark(a, b)}`).join('、'),
    '',
  ];
}

/** 生成の報告を、利用者に判断を仰ぐ項目として Markdown にする。 */
function formatGeneration(report: GenerationReport, input: GenerateInput): string[] {
  const name = new Map(input.stations.map((s) => [s.id, s.nameKana]));
  const n = (id: string) => (id.startsWith('@') ? `(${id.slice(1).replace(',', ', ')}) のマス` : (name.get(id) ?? id));
  const lines = ['## 利用者に判断を仰ぐ項目', ''];
  lines.push(`### 陸に置けなかった駅・実際の位置から1格子以内に置けなかった駅(${report.stationIssues.length})`, '');
  if (report.stationIssues.length === 0) lines.push('なし', '');
  else {
    lines.push('| 駅 | 理由 | 置いた格子点 | 実際の位置(格子) |', '|---|---|---|---|');
    for (const issue of report.stationIssues) {
      const s = input.stations.find((x) => x.id === issue.id)!;
      const real = gridPositionOf(s.lat, s.lon);
      const reason = {
        coast: '1格子以内に陸がなく、陸と海の境界付近の海に置いた',
        noLand: '1格子以内に陸も境界付近もない',
        overlap: '1格子以内の陸がほかの駅で埋まっている(重なる)',
      }[issue.reason];
      lines.push(
        `| ${n(issue.id)} | ${reason} | (${issue.point.col}, ${issue.point.row}) | (${real.col.toFixed(2)}, ${real.row.toFixed(2)}) |`,
      );
    }
    lines.push('');
  }
  lines.push(`### 線が5本以上ある駅(${report.crowdedStations.length})`, '');
  lines.push(
    ...(report.crowdedStations.length === 0
      ? ['なし']
      : [
          '入力の駅のつながりの数。格子では1駅から縦横の4本までしか線を出せないので、ほかの駅を経由するか、分岐させる。',
          '',
          ...report.crowdedStations.map((s) => `- ${n(s.id)}: ${s.links}本`),
        ]),
    '',
  );
  lines.push(`### ほかの駅を経由して最小の格子数でつながるので引かなかった線(${report.satisfiedLinks.length})`, '');
  lines.push(...(report.satisfiedLinks.length === 0 ? ['なし'] : [report.satisfiedLinks.map((l) => `${n(l.a)}–${n(l.b)}`).join('、')]), '');
  const branchedAtSquare = report.branchedLinks.filter((l) => l.atStation === undefined).length;
  lines.push(
    `### 駅から引けず、分岐させた線(${report.branchedLinks.length}。網の途中の駅から ${report.branchedLinks.length - branchedAtSquare}、分岐のマスから ${branchedAtSquare})`,
    '',
  );
  lines.push(
    ...(report.branchedLinks.length === 0
      ? ['なし']
      : report.branchedLinks.map((l) => {
          const where = l.atStation ? `駅 ${n(l.atStation)}` : `分岐のマス (${l.at.col}, ${l.at.row})`;
          const steps = l.steps > l.distance ? `${l.steps}格子、最小${l.distance}格子` : `${l.steps}格子(最小)`;
          return `- ${n(l.a)}–${n(l.b)}: ${n(l.a)}から網をたどって着く${where}から引いた(${steps})`;
        })),
    '',
  );
  lines.push(`### 駅から駅へ引いたが、最小の格子数より長い経路になった線(${report.detourLinks.length})`, '');
  lines.push(
    ...(report.detourLinks.length === 0
      ? ['なし']
      : [report.detourLinks.map((l) => `${n(l.a)}–${n(l.b)}(${l.steps}格子、最小${l.distance}格子)`).join('、')]),
    '',
  );
  lines.push(`### 6マス以上になる駅間(${report.longLinks.length})`, '');
  lines.push(
    ...(report.longLinks.length === 0
      ? ['なし']
      : [
          '接続の長さの上限と曲がる所から、最少でも6マス以上になる(特別な道でない長い区間)。間に駅を足すか、線を減らす候補。',
          '',
          ...report.longLinks.map((l) => `- ${n(l.a)}–${n(l.b)}: ${l.squares}マス`),
        ]),
    '',
  );
  lines.push(`### 航路(${report.seaRoutes.length})`, '');
  lines.push(
    ...(report.seaRoutes.length === 0
      ? ['なし']
      : [
          '| 航路 | マス | 経路の格子数 | 途中で通った陸の格子点 |',
          '|---|---|---|---|',
          ...report.seaRoutes.map((r) => `| ${n(r.a)}–${n(r.b)} | ${r.squares} | ${r.steps} | ${r.landPoints} |`),
        ]),
    '',
  );
  lines.push(`### つなげなかった線(${report.unroutedLinks.length})`, '');
  if (report.unroutedLinks.length === 0) lines.push('なし', '');
  else {
    for (const l of report.unroutedLinks) {
      const why = l.reason === 'noRoute' ? 'ほかのマスや経路、広い海に阻まれた' : '駅の一覧にない駅を含む';
      lines.push(`- ${n(l.a)}–${n(l.b)}: ${why}`);
    }
    lines.push('');
  }
  lines.push(`### 使えなかった手で書いた指定(${report.manualIssues.length})`, '');
  lines.push(...(report.manualIssues.length === 0 ? ['なし'] : report.manualIssues.map((m) => `- ${m}`)), '');
  return lines;
}

main();
