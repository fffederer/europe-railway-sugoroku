import { describe, expect, it } from 'vitest';
import type { Board } from '../board/types';
import { monthly, noMischief } from '../board/testing';
import { currentSquare, distanceToDestination, startGame, type GameState } from './engine';
import { mulberry32 } from './random';
import {
  board,
  confirm,
  diceSequence,
  newGame,
  play,
  roll,
  step,
  twoPresidents,
  valueSequence,
} from './testing';

const MAN = 10_000;

/** 駅が開始駅のほかに1つだけの盤面。プラスマス・マイナスマスは目的地にならない。 */
const twoStations: Board = {
  startStationId: 'S',
  squares: [
    { id: 'P', kind: 'plus', lat: 0, lon: 0 },
    { id: 'S', kind: 'station', lat: 0, lon: 0, nameKana: 'S', nameEn: 'S', properties: [] },
    { id: 'M', kind: 'minus', lat: 0, lon: 0 },
    { id: 'T', kind: 'station', lat: 0, lon: 0, nameKana: 'T', nameEn: 'T', properties: [] },
  ],
  links: [
    { a: 'S', b: 'P' },
    { a: 'S', b: 'M' },
    { a: 'S', b: 'T' },
  ],
  squareAmounts: {
    plus: monthly(() => [10 * MAN]),
    minus: monthly(() => [10 * MAN]),
    yearlyGrowth: 0.5,
  },
  cards: [],
  kobold: noMischief,
};

const SEEDS = Array.from({ length: 50 }, (_, seed) => seed);

describe('最初の目的地', () => {
  it('ゲーム開始時に、開始駅以外の駅から抽選される', () => {
    const drawn = new Set(
      SEEDS.map((seed) => startGame(board, twoPresidents, mulberry32, seed).destination),
    );
    expect(drawn.has('A')).toBe(false);
    for (const destination of drawn) expect(['B', 'C', 'D', 'E', 'F', 'Z']).toContain(destination);
    // 抽選なので、いつも同じ駅にはならない。
    expect(drawn.size).toBeGreaterThan(1);
  });

  it('駅でないマスは目的地にならない', () => {
    for (const seed of SEEDS) {
      expect(startGame(twoStations, twoPresidents, mulberry32, seed).destination).toBe('T');
    }
  });
});

/** 目的地が `destination` の新しいゲーム。盤面は A - B - C - D と、環状の B - E - F - B。 */
const heading = (destination: string): GameState => ({ ...newGame(), destination });

describe('目的地への到着', () => {
  it('出目ぴったりで止まると到着になり、援助金 1億1250万円を受け取る', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), step('C'), confirm], heading('C'));
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'C' });
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'destinationReward',
      amount: 11250 * MAN,
      money: 12250 * MAN,
    });
    expect(state.presidents.map((p) => p.money)).toEqual([12250 * MAN, 1000 * MAN]);
  });

  it('通過しただけでは到着にならない', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), step('C'), confirm], heading('B'));
    expect(events.some((e) => e.type === 'destinationReached')).toBe(false);
    expect(state.presidents[0]!.money).toBe(1000 * MAN);
    expect(state.destination).toBe('B');
  });

  it('止まれるマスにいても、確定するまでは到着にならない', () => {
    const { state, events } = play(diceSequence(1), [roll, step('B')], heading('B'));
    expect(events.some((e) => e.type === 'destinationReached')).toBe(false);
    expect(state.presidents[0]!.money).toBe(1000 * MAN);
  });

  it('到着の出来事は、止まったあと、次の社長の番の前に返る', () => {
    const { events } = play(diceSequence(1), [roll, step('B'), confirm], heading('B'));
    expect(events.map((e) => e.type)).toEqual([
      'diceRolled',
      'stepped',
      'moveConfirmed',
      'destinationReached',
      'moneyChanged',
      'koboldMoved',
      'destinationChosen',
      'turnStarted',
    ]);
  });
});

describe('援助金の額', () => {
  /** 1年目の4月から months か月たった、目的地が T のゲーム。年数の補正値は1年ごとに 0.5 上がる。 */
  const after = (months: number): GameState => ({
    ...newGame(twoPresidents, 0, twoStations),
    elapsedMonths: months,
    destination: 'T',
  });
  const reward = (from: GameState) =>
    play(diceSequence(1), [roll, step('T'), confirm], from, twoStations).state.presidents[0]!.money -
    1000 * MAN;

  it('基準額に年数の補正値を掛けた額になる', () => {
    // 1年目の3月は 1 倍、2年目の4月は 1.5 倍、3年目は 2 倍。
    expect(reward(after(11))).toBe(11250 * MAN);
    // 1億1250万円 × 1.5 = 1億6875万円で、10万円未満を四捨五入して 1億6880万円になる。
    expect(reward(after(12))).toBe(16880 * MAN);
    expect(reward(after(24))).toBe(22500 * MAN);
  });
});

describe('次の目的地', () => {
  /** 出目1で A から目的地 B に着く。draw は次の目的地の抽選に使う乱数の値。 */
  const arriveAtB = (draw: number) =>
    play(valueSequence(0, draw), [roll, step('B'), confirm], heading('B'));

  it('到着すると、到着した目的地を除く全駅から抽選される', () => {
    // 候補は A・C・D・E・F・Z の6駅。開始駅も候補になる。
    const drawn = [0, 0.2, 0.4, 0.6, 0.8, 0.99].map((draw) => arriveAtB(draw).state.destination);
    expect(drawn).toEqual(['A', 'C', 'D', 'E', 'F', 'Z']);
  });

  it('決まった目的地が出来事として返る', () => {
    expect(arriveAtB(0.4).events).toContainEqual({ type: 'destinationChosen', destination: 'D' });
  });

  it('到着された駅に、あとから別の社長が止まっても到着にならない', () => {
    const { state, events } = play(
      valueSequence(0, 0.4, 0),
      [roll, step('B'), confirm, roll, step('B'), confirm],
      heading('B'),
    );
    expect(events.filter((e) => e.type === 'destinationReached')).toHaveLength(1);
    expect(state.presidents.map((p) => p.money)).toEqual([12250 * MAN, 1000 * MAN]);
    expect(state.destination).toBe('D');
  });
});

describe('目的地までのマス数', () => {
  it('路線をたどった最短のマス数になる', () => {
    // A - B - C - D。
    expect(distanceToDestination(board, heading('D'), 'A')).toBe(3);
    expect(distanceToDestination(board, heading('D'), 'C')).toBe(1);
    // 環状の B - E - F - B は、近い側を回る。
    expect(distanceToDestination(board, heading('F'), 'A')).toBe(2);
    expect(distanceToDestination(board, heading('F'), 'E')).toBe(1);
  });

  it('目的地にいるときは 0', () => {
    expect(distanceToDestination(board, heading('D'), 'D')).toBe(0);
  });

  it('移動中のマスからも数えられる', () => {
    const { state } = play(diceSequence(3), [roll, step('B'), step('C')], heading('D'));
    expect(distanceToDestination(board, state, currentSquare(state))).toBe(1);
  });
});
