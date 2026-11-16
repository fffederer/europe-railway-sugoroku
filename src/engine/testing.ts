import { monthly, noMischief } from '../board/testing';
import type { Board, Square } from '../board/types';
import {
  applyCommand,
  startGame,
  type Command,
  type GameEvent,
  type GameSetup,
  type GameState,
} from './engine';
import { mulberry32, type RandomSource } from './random';

/**
 * テスト用の盤面。
 *
 *   A - B - C - D        D は行き止まり
 *       B - E - F - B    B・E・F は環状
 *   Z                    どこともつながっていない駅(REMOTE_STATION)
 */
const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties: [],
});

/**
 * だれも着けない駅。newGame はこれを目的地にするので、
 * 目的地を扱わないテストでは、どの駅に止まっても到着にならない。
 */
export const REMOTE_STATION = 'Z';

export const board: Board = {
  startStationId: 'A',
  squares: ['A', 'B', 'C', 'D', 'E', 'F', REMOTE_STATION].map(station),
  links: [
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
    { a: 'C', b: 'D' },
    { a: 'B', b: 'E' },
    { a: 'E', b: 'F' },
    { a: 'F', b: 'B' },
  ],
  squareAmounts: {
    plus: monthly(() => [1_000_000]),
    minus: monthly(() => [1_000_000]),
    yearlyGrowth: 0,
  },
  cards: [],
  kobold: noMischief,
};

/** 社長2人・5年の設定。 */
export const twoPresidents: GameSetup = {
  presidents: [
    { name: 'あか', color: 'red' },
    { name: 'あお', color: 'blue' },
  ],
  years: 5,
};

/** 決まった出目を順に出す乱数源。状態は「次に出す出目の番号」。 */
export function diceSequence(...faces: number[]): RandomSource {
  return {
    next(state) {
      const face = faces[state % faces.length]!;
      return { value: (face - 0.5) / 6, state: state + 1 };
    },
  };
}

/** 決まった値(0以上1未満)を順に出す乱数源。状態は「次に出す値の番号」。 */
export function valueSequence(...values: number[]): RandomSource {
  return {
    next(state) {
      return { value: values[state % values.length]!, state: state + 1 };
    },
  };
}

/**
 * 新しいゲーム。行動順の抽選で乱数を使ったあと、乱数源の状態を 0 に戻すので、
 * diceSequence の出目は最初の1つから順に出る。目的地は、だれも着けない駅にする。
 */
export function newGame(setup: GameSetup = twoPresidents, seed = 0, onBoard: Board = board): GameState {
  return {
    ...startGame(onBoard, setup, mulberry32, seed),
    rngState: 0,
    destination: REMOTE_STATION,
  };
}

/** コマンドを順に渡し、最後の状態と、出来事の列をすべてつないだものを返す。 */
export function play(
  random: RandomSource,
  commands: Command[],
  from: GameState = newGame(),
  onBoard: Board = board,
) {
  let state = from;
  const events: GameEvent[] = [];
  for (const command of commands) {
    const result = applyCommand(onBoard, state, command, random);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

export const roll: Command = { type: 'rollDice' };
export const step = (to: string): Command => ({ type: 'step', to });
export const confirm: Command = { type: 'confirmMove' };
