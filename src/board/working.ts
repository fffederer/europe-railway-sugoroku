import { BUNDLED_CARDS } from './cards';
import { latLonOfGridPoint, type GridPoint } from './grid';
import { BUNDLED_KOBOLD } from './kobold';
import { gridPropertiesOf } from './grid-properties';
import { SQUARE_AMOUNTS } from './square-amounts';
import { bundledInfoOf } from './station-info';
import type { Board, Link, PlainSquare, RandomEventDefinition, Square, StationSquare } from './types';
import { validateBoard, type BoardProblem } from './validate';

/**
 * 格子の盤面のデータ: 盤面の生成スクリプトが、地域のフォルダ(scripts/board-gen/regions/*)に書き出すもの。
 * 盤面全体(europe)のものが同梱の盤面(bundled.ts)になり、地域ごとのものは開発用の画面と検査スクリプト(scripts/board-check)が読む。
 */
export type WorkingBoardData = {
  startStationId: string;
  stations: WorkingStation[];
  squares: WorkingPlainSquare[];
  links: Link[];
};

/** 駅: 置く格子点と、実際の位置(緯度経度)を持つ。物件は物件データの表(grid-properties.ts)から、解説・クイズは station-info.ts にあればそれを使う。 */
export type WorkingStation = GridPoint &
  Pick<StationSquare, 'id' | 'lat' | 'lon' | 'nameKana' | 'nameEn' | 'country' | 'port' | 'cardShop' | 'island'>;

/** 駅以外のマス: 置く格子点を持つ。緯度経度は格子点から決まる。 */
export type WorkingPlainSquare = GridPoint & Pick<PlainSquare, 'id' | 'kind' | 'crossing'>;

/**
 * 格子の盤面のデータを、ゲームの盤面にする。カード・金額・コボルトは同梱のものを使い、ランダムイベントは events を持つ。
 * 読み込む時点で整合性を検証し、問題があれば例外を投げる(格子の検証は、海岸線のデータが要るので検査スクリプトで行う)。
 */
export function loadWorkingBoard(data: WorkingBoardData, events: RandomEventDefinition[] = []): Board {
  const board = { ...buildWorkingBoard(data), events };
  throwIfAny(validateBoard(board));
  return board;
}

/**
 * 地域ごとの盤面で、航路を足す(課題11)までは避けられない整合性の問題。島の駅へ行けないことと、港の駅に航路がないこと。
 */
const REGIONAL_PROBLEMS: ReadonlySet<BoardProblem['code']> = new Set(['unreachableSquare', 'portWithoutSeaRoute']);

/**
 * 地域ごとの作業用の盤面を読み込む。航路を足す前で避けられない問題(REGIONAL_PROBLEMS)は例外にせず返し、
 * 開発用の画面と検査スクリプトが、問題を示しながら盤面を見せ、数値を計算できるようにする。ほかの問題があれば例外を投げる。
 */
export function loadRegionalWorkingBoard(data: WorkingBoardData): { board: Board; problems: BoardProblem[] } {
  const board = buildWorkingBoard(data);
  const problems = validateBoard(board);
  if (problems.some((p) => !REGIONAL_PROBLEMS.has(p.code))) throwIfAny(problems);
  return { board, problems };
}

function throwIfAny(problems: BoardProblem[]): void {
  if (problems.length === 0) return;
  const list = problems.map((p) => `${p.code}: ${p.subject}`).join(', ');
  throw new Error(`盤面データに問題があります: ${list}`);
}

/** 格子の盤面のデータを、整合性を検証せずに、ランダムイベントのないゲームの盤面の形にする。 */
function buildWorkingBoard(data: WorkingBoardData): Board {
  const stations: Square[] = data.stations.map(({ col, row, ...station }) => ({
    ...station,
    kind: 'station',
    gridPoint: { col, row },
    properties: gridPropertiesOf(station.id),
    ...bundledInfoOf(station.id),
  }));
  const plains: Square[] = data.squares.map(({ col, row, ...square }) => ({
    ...square,
    ...latLonOfGridPoint({ col, row }),
    gridPoint: { col, row },
  }));
  const board: Board = {
    startStationId: data.startStationId,
    squares: [...stations, ...plains],
    links: data.links,
    squareAmounts: SQUARE_AMOUNTS,
    cards: BUNDLED_CARDS,
    kobold: BUNDLED_KOBOLD,
    events: [],
  };
  return board;
}
