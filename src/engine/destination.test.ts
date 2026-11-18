import { describe, expect, it } from 'vitest';
import type { Board } from '../board/types';
import { monthly, noMischief } from '../board/testing';
import {
  arrivalStreakBonusRate,
  currentSquare,
  distanceToDestination,
  startGame,
  type GameState,
} from './engine';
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
  it('出目ぴったりで止まると到着になり、援助金 1億4620万円を受け取る', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), step('C'), confirm], heading('C'));
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'C' });
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'destinationReward',
      amount: 14620 * MAN,
      money: 15620 * MAN,
    });
    expect(state.presidents.map((p) => p.money)).toEqual([15620 * MAN, 1000 * MAN]);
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
    expect(reward(after(11))).toBe(14620 * MAN);
    // 1億4620万円 × 1.5 = 2億1930万円。
    expect(reward(after(12))).toBe(21930 * MAN);
    expect(reward(after(24))).toBe(29240 * MAN);
  });

  it('基準額は年数で段階的に上がる', () => {
    const flat: Board = { ...twoStations, squareAmounts: { ...twoStations.squareAmounts, yearlyGrowth: 0 } };
    const rewardIn = (year: number): number => {
      const from = { ...after(0), elapsedMonths: (year - 1) * 12 };
      return play(diceSequence(1), [roll, step('T'), confirm], from, flat).state.presidents[0]!.money - 1000 * MAN;
    };
    expect([1, 7].map(rewardIn)).toEqual([14620 * MAN, 14620 * MAN]);
    expect([8, 15].map(rewardIn)).toEqual([21350 * MAN, 21350 * MAN]);
    expect([16, 31].map(rewardIn)).toEqual([32370 * MAN, 32370 * MAN]);
    expect([32, 63].map(rewardIn)).toEqual([54380 * MAN, 54380 * MAN]);
    expect([64, 99].map(rewardIn)).toEqual([82220 * MAN, 82220 * MAN]);
  });
});

describe('連続到着ボーナス', () => {
  /** 目的地 B に、行動順で先の社長(0)が出目1で着く。streak は着く前の連続到着の記録。 */
  const arriveWith = (streak: GameState['arrivalStreak']) =>
    play(diceSequence(1), [roll, step('B'), confirm], { ...heading('B'), arrivalStreak: streak });
  const bonusOf = (events: ReturnType<typeof arriveWith>['events']) =>
    events.filter((e) => e.type === 'moneyChanged' && e.cause === 'arrivalStreakBonus');

  it('ゲームの開始時は、だれも連続して到着していない', () => {
    expect(startGame(board, twoPresidents, mulberry32, 0).arrivalStreak).toBeNull();
  });

  it('最初の到着では、ボーナスはなく、連続1回目として数える', () => {
    const { state, events } = arriveWith(null);
    expect(bonusOf(events)).toEqual([]);
    expect(state.arrivalStreak).toEqual({ president: 0, count: 1 });
  });

  it('同じ社長が2回続けて到着すると、援助金の25%のボーナスを受け取る', () => {
    const { state, events } = arriveWith({ president: 0, count: 1 });
    // 1億4620万円の25% = 3655万円で、10万円未満を四捨五入して 3660万円。
    expect(events).toContainEqual({ type: 'arrivalStreakContinued', president: 0, count: 2 });
    expect(bonusOf(events)).toEqual([
      {
        type: 'moneyChanged',
        president: 0,
        cause: 'arrivalStreakBonus',
        amount: 3660 * MAN,
        money: (1000 + 14620 + 3660) * MAN,
      },
    ]);
    expect(state.arrivalStreak).toEqual({ president: 0, count: 2 });
  });

  it('ボーナスは援助金のあとに受け取る', () => {
    const types = arriveWith({ president: 0, count: 1 }).events.map((e) =>
      e.type === 'moneyChanged' ? e.cause : e.type,
    );
    expect(types.indexOf('destinationReward')).toBeLessThan(types.indexOf('arrivalStreakContinued'));
    expect(types.indexOf('arrivalStreakContinued')).toBeLessThan(types.indexOf('arrivalStreakBonus'));
  });

  it('ほかの社長が到着すると、連続は途切れる', () => {
    const { state, events } = arriveWith({ president: 1, count: 5 });
    expect(bonusOf(events)).toEqual([]);
    expect(events.some((e) => e.type === 'arrivalStreakContinued')).toBe(false);
    expect(state.arrivalStreak).toEqual({ president: 0, count: 1 });
  });

  it('15回目以降の連続到着は、援助金の1000%', () => {
    expect(bonusOf(arriveWith({ president: 0, count: 14 }).events)[0]).toMatchObject({ amount: 146200 * MAN });
    expect(bonusOf(arriveWith({ president: 0, count: 20 }).events)[0]).toMatchObject({ amount: 146200 * MAN });
  });

  it('ボーナスの割合は、連続した回数で決まる', () => {
    const counts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
    expect(counts.map(arrivalStreakBonusRate)).toEqual([
      0, 0.25, 0.5, 1, 1.2, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10,
    ]);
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
    expect(state.presidents.map((p) => p.money)).toEqual([15620 * MAN, 1000 * MAN]);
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
