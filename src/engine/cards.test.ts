import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, Square } from '../board/types';
import { HAND_LIMIT, type HeldCard } from './cards';
import { remainingSteps, type Command, type GameState } from './engine';
import {
  confirm,
  diceSequence,
  newGame,
  play,
  REMOTE_STATION,
  roll,
  step,
  twoPresidents,
  valueSequence,
} from './testing';

const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties: [],
});

const ticket = (id: string, dice: number, weight = 0): CardDefinition => ({
  id,
  name: id,
  description: `サイコロを${dice}個振る`,
  effect: { kind: 'dice', dice },
  weight,
});

const RAPID = ticket('rapid', 2, 1);
const EXPRESS = ticket('express', 3);
const HIGH_SPEED = ticket('highSpeed', 4);
const TRANSCONTINENTAL = ticket('transcontinental', 5);
const RAPID_PASS: CardDefinition = { ...ticket('rapidPass', 2, 1), uses: { min: 5, max: 7 } };
const THREE_STEPS: CardDefinition = {
  id: 'threeSteps',
  name: '3マスきっぷ',
  description: '3マス進む',
  effect: { kind: 'steps', steps: 3 },
  weight: 2,
};

/**
 * カードマスのある盤面。
 *
 *   K(カードマス) - S(開始駅) - A - B - C(駅)
 *   Z(目的地。どこともつながっていない駅)
 *
 * カードマスの出やすさは、快速きっぷ 1、快速定期券 1、3マスきっぷ 2。ほかは出ない。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    { id: 'K', kind: 'card', lat: 0, lon: 0 },
    station('A'),
    station('B'),
    station('C'),
    station(REMOTE_STATION),
  ],
  links: [
    { a: 'S', b: 'K' },
    { a: 'S', b: 'A' },
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
  ],
  squareAmounts: {
    plus: monthly(() => [1_000_000]),
    minus: monthly(() => [1_000_000]),
    yearlyGrowth: 0,
  },
  cards: [RAPID, RAPID_PASS, THREE_STEPS, EXPRESS, HIGH_SPEED, TRANSCONTINENTAL],
  kobold: noMischief,
};

const held = (card: CardDefinition, remainingUses = 1): HeldCard => ({ card: card.id, remainingUses });

/** 最初の番の社長が hand を手札に持っている、新しいゲーム。 */
const holding = (...hand: HeldCard[]): GameState => {
  const state = newGame(twoPresidents, 0, board);
  return { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, hand } : p)) };
};

const use = (index: number): Command => ({ type: 'useCard', index });
const discard = (index: number): Command => ({ type: 'discardCard', index });

/** 乱数の値 0 は、サイコロでは出目1になる。 */
const ROLL_ONE = 0;

/** 出目1でカードマスへ進んで止まる。draws はカードの抽選に使う乱数の値。 */
const stopAtCardSquare = (draws: number[], from: GameState = holding(), onBoard: Board = board) =>
  play(valueSequence(ROLL_ONE, ...draws), [roll, step('K'), confirm], from, onBoard);

describe('カードマス', () => {
  it('止まると、抽選したカードが1枚手に入る', () => {
    const { state, events } = stopAtCardSquare([0]);
    expect(state.presidents[0]!.hand).toEqual([held(RAPID)]);
    expect(events).toContainEqual({ type: 'cardGained', president: 0, card: 'rapid' });
    // 手札が上限に収まっていれば、そのまま次の社長の番になる。
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('カードは、盤面データの出やすさの割合で出る', () => {
    // 出やすさは 1 : 1 : 2 なので、乱数の値 0〜0.25 は快速きっぷ、0.25〜0.5 は快速定期券、0.5〜1 は3マスきっぷ。
    const drawn = (value: number) => stopAtCardSquare([value, 0]).state.presidents[0]!.hand[0]!.card;
    expect([0, 0.24, 0.25, 0.49, 0.5, 0.99].map(drawn)).toEqual([
      'rapid',
      'rapid',
      'rapidPass',
      'rapidPass',
      'threeSteps',
      'threeSteps',
    ]);
  });

  it('出やすさの数値を変えると、出るカードが変わる', () => {
    const adjusted: Board = {
      ...board,
      cards: [{ ...RAPID, weight: 0 }, { ...EXPRESS, weight: 3 }, { ...THREE_STEPS, weight: 1 }],
    };
    const drawn = (value: number) =>
      stopAtCardSquare([value], newGame(twoPresidents, 0, adjusted), adjusted).state.presidents[0]!
        .hand[0]!.card;
    expect([0, 0.74, 0.75].map(drawn)).toEqual(['express', 'express', 'threeSteps']);
  });

  it('手に入れたカードは、手札の最後に加わる', () => {
    const { state } = stopAtCardSquare([0.5], holding(held(EXPRESS)));
    expect(state.presidents[0]!.hand).toEqual([held(EXPRESS), held(THREE_STEPS)]);
  });

  it('カードマス以外のマスでは、カードは手に入らない', () => {
    const { state, events } = play(diceSequence(1), [roll, step('A'), confirm], holding(), board);
    expect(state.presidents[0]!.hand).toEqual([]);
    expect(events.some((e) => e.type === 'cardGained')).toBe(false);
  });

  it('出るカードが1つもない盤面では、何も手に入らず、抽選もしない', () => {
    const empty: Board = { ...board, cards: [{ ...RAPID, weight: 0 }] };
    const { state, events } = stopAtCardSquare([0], newGame(twoPresidents, 0, empty), empty);
    expect(state.presidents[0]!.hand).toEqual([]);
    expect(events.some((e) => e.type === 'cardGained')).toBe(false);
    // 乱数を使ったのは、サイコロの1回だけ。
    expect(state.rngState).toBe(1);
  });

  it('ほかの社長の手札は変わらない', () => {
    const { state } = stopAtCardSquare([0]);
    expect(state.presidents[1]!.hand).toEqual([]);
  });
});

describe('手札の上限', () => {
  const full = Array.from({ length: HAND_LIMIT }, () => held(EXPRESS));

  it('手札は8枚まで', () => {
    expect(HAND_LIMIT).toBe(8);
  });

  it('8枚目までは、捨てずに持てる', () => {
    const { state, events } = stopAtCardSquare([0], holding(...full.slice(1)));
    expect(state.presidents[0]!.hand).toHaveLength(8);
    expect(events.some((e) => e.type === 'discardRequired')).toBe(false);
    expect(state.currentIndex).toBe(1);
  });

  it('9枚目を手に入れたら、捨てる1枚を選ぶまで番が終わらない', () => {
    const { state, events } = stopAtCardSquare([0], holding(...full));
    expect(state.presidents[0]!.hand).toHaveLength(9);
    expect(events.slice(-2)).toEqual([
      { type: 'cardGained', president: 0, card: 'rapid' },
      { type: 'discardRequired', president: 0 },
    ]);
    expect(state.turn).toEqual({ phase: 'discarding' });
    expect(state.currentIndex).toBe(0);
  });

  it('選んだ1枚を捨てると8枚に戻り、次の社長の番になる', () => {
    const before = stopAtCardSquare([0], holding(held(HIGH_SPEED), ...full.slice(1))).state;
    const { state, events } = play(diceSequence(1), [discard(0)], before, board);
    expect(state.presidents[0]!.hand).toEqual([...full.slice(1), held(RAPID)]);
    expect(events).toEqual([
      { type: 'cardDiscarded', president: 0, card: 'highSpeed' },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('手に入れたばかりのカードも捨てられる', () => {
    const before = stopAtCardSquare([0], holding(...full)).state;
    const { state } = play(diceSequence(1), [discard(8)], before, board);
    expect(state.presidents[0]!.hand).toEqual(full);
  });

  it('捨てる1枚を選ぶまで、ほかの操作はできない', () => {
    const before = stopAtCardSquare([0], holding(...full)).state;
    for (const command of [roll, step('S'), confirm, use(0)]) {
      const { state, events } = play(diceSequence(1), [command], before, board);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'discarding' }]);
      expect(state).toEqual(before);
    }
  });

  it('手札にない番号のカードは捨てられない', () => {
    const before = stopAtCardSquare([0], holding(...full)).state;
    const { state, events } = play(diceSequence(1), [discard(9)], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'noSuchCard' }]);
    expect(state).toEqual(before);
  });

  it('手札が上限を超えていないときは、カードを捨てられない', () => {
    const before = holding(held(EXPRESS));
    const { state, events } = play(diceSequence(1), [discard(0)], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notDiscarding' }]);
    expect(state).toEqual(before);
  });
});

describe('きっぷ', () => {
  it.each([
    { card: RAPID, faces: [3, 5], total: 8 },
    { card: EXPRESS, faces: [6, 1, 4], total: 11 },
    { card: HIGH_SPEED, faces: [2, 2, 6, 5], total: 15 },
    { card: TRANSCONTINENTAL, faces: [1, 6, 3, 4, 6], total: 20 },
  ])('$card.id はサイコロを $faces.length 個振り、合計の数だけ進める', ({ card, faces, total }) => {
    const { state, events } = play(diceSequence(...faces), [use(0)], holding(held(card)), board);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: card.id, usedUp: true },
      { type: 'diceRolled', value: total, faces },
    ]);
    expect(remainingSteps(state)).toBe(total);
  });

  it('使うと手札からなくなり、ほかのカードは残る', () => {
    const before = holding(held(EXPRESS), held(RAPID), held(THREE_STEPS));
    const { state } = play(diceSequence(1, 1), [use(1)], before, board);
    expect(state.presidents[0]!.hand).toEqual([held(EXPRESS), held(THREE_STEPS)]);
  });

  it('振った合計の数だけ進んで、止まれる', () => {
    const { state, events } = play(
      diceSequence(1, 2),
      [use(0), step('A'), step('B'), step('C'), confirm],
      holding(held(RAPID)),
      board,
    );
    expect(state.presidents[0]!.position).toBe('C');
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('合計に満たない歩数では止まれない', () => {
    const { events } = play(diceSequence(1, 2), [use(0), step('A'), confirm], holding(held(RAPID)), board);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'stepsRemaining' });
  });
});

describe('定期券', () => {
  it.each([
    { draw: 0, uses: 5 },
    { draw: 0.34, uses: 6 },
    { draw: 0.99, uses: 7 },
  ])('入手時に、使える回数が5〜7回の中から決まる(抽選の値 $draw で $uses 回)', ({ draw, uses }) => {
    const { state } = stopAtCardSquare([0.25, draw]);
    expect(state.presidents[0]!.hand).toEqual([held(RAPID_PASS, uses)]);
  });

  it('使っても、回数が残っている間は手札に残る', () => {
    const { state, events } = play(diceSequence(3, 5), [use(0)], holding(held(RAPID_PASS, 5)), board);
    expect(state.presidents[0]!.hand).toEqual([held(RAPID_PASS, 4)]);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'rapidPass', usedUp: false },
      { type: 'diceRolled', value: 8, faces: [3, 5] },
    ]);
  });

  it('使い切ると、手札からなくなる', () => {
    const { state, events } = play(diceSequence(3, 5), [use(0)], holding(held(RAPID_PASS, 1)), board);
    expect(state.presidents[0]!.hand).toEqual([]);
    expect(events[0]).toEqual({ type: 'cardUsed', president: 0, card: 'rapidPass', usedUp: true });
  });

  it('5回使える定期券は、5回目を使うとなくなる', () => {
    // 毎月、定期券を使って2マス(出目 1+1)進み、S と B の間を行き来する。
    // もう1人の社長は、サイコロの出目1で S と A の間を行き来する。
    let state = holding(held(RAPID_PASS, 5));
    const lengths: number[] = [];
    for (let month = 0; month < 5; month++) {
      const mine = state.presidents[0]!.position === 'S' ? ['A', 'B'] : ['A', 'S'];
      const others = state.presidents[1]!.position === 'S' ? 'A' : 'S';
      state = play(
        diceSequence(1),
        [use(0), step(mine[0]!), step(mine[1]!), confirm, roll, step(others), confirm],
        state,
        board,
      ).state;
      lengths.push(state.presidents[0]!.hand.length);
    }
    expect(lengths).toEqual([1, 1, 1, 1, 0]);
  });
});

describe('マスきっぷ', () => {
  it('サイコロを振らずに、指定の数だけ進める', () => {
    const before = holding(held(THREE_STEPS));
    const { state, events } = play(diceSequence(6), [use(0)], before, board);
    expect(events).toEqual([{ type: 'cardUsed', president: 0, card: 'threeSteps', usedUp: true }]);
    expect(remainingSteps(state)).toBe(3);
    expect(state.presidents[0]!.hand).toEqual([]);
    // 乱数は使わない。
    expect(state.rngState).toBe(before.rngState);
  });

  it('指定の数ちょうど進んだマスに止まる', () => {
    const commands = [use(0), step('A'), step('B'), step('C'), confirm];
    const { state } = play(diceSequence(6), commands, holding(held(THREE_STEPS)), board);
    expect(state.presidents[0]!.position).toBe('C');
  });

  it('目的地にぴったり止まると、到着になる', () => {
    const before = { ...holding(held(THREE_STEPS)), destination: 'C' };
    const commands = [use(0), step('A'), step('B'), step('C'), confirm];
    const { events } = play(valueSequence(0), commands, before, board);
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'C' });
  });

  it.each([1, 2, 3, 4, 5, 6])('%i マスきっぷは %i マス進める', (steps) => {
    const card: CardDefinition = { ...THREE_STEPS, id: `steps${steps}`, effect: { kind: 'steps', steps } };
    const onBoard: Board = { ...board, cards: [card] };
    const before = holding(held(card));
    expect(remainingSteps(play(diceSequence(1), [use(0)], before, onBoard).state)).toBe(steps);
  });
});

describe('カードを使った月', () => {
  it('カードを使ったら、その月はサイコロを振れない', () => {
    const before = play(diceSequence(1), [use(0)], holding(held(THREE_STEPS)), board).state;
    const { state, events } = play(diceSequence(1), [roll], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'cardUsedThisMonth' }]);
    expect(state).toEqual(before);
  });

  it('1か月に使えるカードは1枚', () => {
    const hand = [held(THREE_STEPS), held(RAPID)];
    const before = play(diceSequence(1), [use(0)], holding(...hand), board).state;
    const { state, events } = play(diceSequence(1), [use(0)], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'cardUsedThisMonth' }]);
    expect(state).toEqual(before);
  });

  it('サイコロを振ったら、その月はカードを使えない', () => {
    const before = play(diceSequence(1), [roll], holding(held(THREE_STEPS)), board).state;
    const { state, events } = play(diceSequence(1), [use(0)], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'alreadyRolled' }]);
    expect(state).toEqual(before);
  });

  it('次の月は、またサイコロを振れる', () => {
    const { events } = play(
      diceSequence(1),
      [use(0), step('A'), step('B'), step('C'), confirm, roll, step('A'), confirm, roll],
      holding(held(THREE_STEPS)),
      board,
    );
    expect(events.at(-1)).toEqual({ type: 'diceRolled', value: 1, faces: [1] });
  });

  it('手札にない番号のカードは使えない', () => {
    const before = holding(held(THREE_STEPS));
    for (const index of [1, -1, 0.5]) {
      const { state, events } = play(diceSequence(1), [use(index)], before, board);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'noSuchCard' }]);
      expect(state).toEqual(before);
    }
  });

  it('ほかの社長の手札のカードは使えない', () => {
    const state = holding();
    const before: GameState = {
      ...state,
      presidents: state.presidents.map((p, i) => (i === 1 ? { ...p, hand: [held(RAPID)] } : p)),
    };
    const { events } = play(diceSequence(1), [use(0)], before, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'noSuchCard' }]);
  });
});

describe('新しいゲーム', () => {
  it('どの社長も、手札なしで始まる', () => {
    expect(newGame(twoPresidents, 0, board).presidents.map((p) => p.hand)).toEqual([[], []]);
  });
});
