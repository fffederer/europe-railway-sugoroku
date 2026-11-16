import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import { MAN, type Board, type CardDefinition, type Property, type Square } from '../board/types';
import type { HeldCard } from './cards';
import { DESTINATION_REWARD_BASE, type Command, type GameSetup, type GameState } from './engine';
import { confirm, newGame, play, REMOTE_STATION, roll, step, valueSequence } from './testing';

const property: Property = {
  id: 'b1',
  name: 'B の物件',
  industry: 'food',
  price: 1000 * MAN,
  ratePercent: 10,
  description: '説明',
  source: '出典',
};

const station = (id: string, properties: Property[] = []): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties,
});

const card = (id: string, effect: CardDefinition['effect']): CardDefinition => ({
  id,
  name: id,
  description: id,
  effect,
  weight: 1,
});

const NIGHT_TRAIN = card('nightTrain', { kind: 'warp', target: 'self' });
const NIGHT_TRAIN_ALL = card('nightTrainAll', { kind: 'warp', target: 'all' });
const BLOW = card('blow', { kind: 'warp', target: 'one' });
const BLOW_ALL = card('blowAll', { kind: 'warp', target: 'others' });
const CHARTER = card('charter', { kind: 'charter', range: 2 });
const SIGNAL = card('signal', { kind: 'rest', target: 'one', months: { min: 3, max: 5 } });
const SUSPENSION = card('suspension', { kind: 'rest', target: 'others', months: { min: 3, max: 5 } });
const SLOW = card('slow', { kind: 'slow', months: 3, maxFace: 3 });
const DEBT_RELIEF = card('debtRelief', { kind: 'clearDebt' });
const EXPRESS = card('express', { kind: 'dice', dice: 3 });

/**
 * 盤面。駅は S・A・B・C・Z の順に並ぶ(ランダムな駅の抽選は、この順)。
 *
 *   K(カードマス) - S(開始駅) - A - B(物件あり) - C - P(プラスマス)
 *   Z(どこともつながっていない駅。目的地)
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    { id: 'K', kind: 'card', lat: 0, lon: 0 },
    station('A'),
    station('B', [property]),
    station('C'),
    { id: 'P', kind: 'plus', lat: 0, lon: 0 },
    station(REMOTE_STATION),
  ],
  links: [
    { a: 'S', b: 'K' },
    { a: 'S', b: 'A' },
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
    { a: 'C', b: 'P' },
  ],
  squareAmounts: {
    plus: monthly(() => [100 * MAN]),
    minus: monthly(() => [100 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [
    NIGHT_TRAIN,
    NIGHT_TRAIN_ALL,
    BLOW,
    BLOW_ALL,
    CHARTER,
    SIGNAL,
    SUSPENSION,
    SLOW,
    DEBT_RELIEF,
    EXPRESS,
  ],
  kobold: noMischief,
};

const threePresidents: GameSetup = {
  presidents: [
    { name: 'あか', color: 'red' },
    { name: 'あお', color: 'blue' },
    { name: 'みどり', color: 'green' },
  ],
  years: 5,
};

const held = (definition: CardDefinition): HeldCard => ({ card: definition.id, remainingUses: 1 });

/** 社長3人(行動順に 0・1・2)のゲーム。最初の番の社長が cards を手札に持つ。 */
const holding = (...cards: CardDefinition[]): GameState => {
  const state = newGame(threePresidents, 0, board);
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, hand: cards.map(held) } : p)),
  };
};

const use = (index: number, target?: number): Command =>
  target === undefined ? { type: 'useCard', index } : { type: 'useCard', index, target };

/** 乱数の値を順に出して、コマンドを渡す。 */
const playWith = (values: number[], commands: Command[], from: GameState) =>
  play(valueSequence(...values), commands, from, board);

const positions = (state: GameState) => state.presidents.map((p) => p.position);
const rests = (state: GameState) => state.presidents.map((p) => p.restMonths);

/** いまの番の社長が、出目1で S と A の間を行き来する。乱数の値は 0 を渡すこと。 */
const moveOne = (from: GameState): Command[] => {
  const here = from.presidents[from.currentIndex]!.position;
  return [roll, step(here === 'S' ? 'A' : 'S'), confirm];
};

describe('夜行列車カード', () => {
  it('ランダムな駅へ移動して、番が終わる', () => {
    // S にいるので、候補は A・B・C・Z。値 0 は A。
    const { state, events } = playWith([0], [use(0)], holding(NIGHT_TRAIN));
    expect(positions(state)).toEqual(['A', 'S', 'S']);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'nightTrain', usedUp: true },
      { type: 'presidentMoved', president: 0, from: 'S', to: 'A' },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(state.presidents[0]!.hand).toEqual([]);
  });

  it('移動先は、いまいる駅を除く駅から抽選する', () => {
    const to = (value: number) => positions(playWith([value], [use(0)], holding(NIGHT_TRAIN)).state)[0];
    expect([0, 0.25, 0.5, 0.75, 0.99].map(to)).toEqual(['A', 'B', 'C', 'Z', 'Z']);
  });

  it('物件のある駅に着いたら、物件を買える', () => {
    const { state, events } = playWith([0.25], [use(0)], holding(NIGHT_TRAIN));
    expect(state.turn).toEqual({ phase: 'buying' });
    expect(events.at(-1)).toEqual({ type: 'propertiesOffered', president: 0, station: 'B' });
    const bought = playWith([0], [{ type: 'buyProperties', properties: ['b1'] }], state);
    expect(bought.state.owners).toEqual({ b1: 0 });
  });

  it('偶然目的地に着いた場合も、到着として援助金を受け取り、次の目的地が決まる', () => {
    const before = { ...holding(NIGHT_TRAIN), destination: 'A' };
    // 移動先の抽選は 0(A)。コボルトは、同じ距離の社長1・2から抽選し、値 0.99 は社長2。
    // 次の目的地は A を除く S・B・C・Z から抽選し、値 0.5 は C。
    const { state, events } = playWith([0, 0.99, 0.5], [use(0)], before);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'nightTrain', usedUp: true },
      { type: 'presidentMoved', president: 0, from: 'S', to: 'A' },
      { type: 'destinationReached', president: 0, destination: 'A' },
      {
        type: 'moneyChanged',
        president: 0,
        cause: 'destinationReward',
        amount: DESTINATION_REWARD_BASE,
        money: 1000 * MAN + DESTINATION_REWARD_BASE,
      },
      { type: 'koboldMoved', from: null, to: 2, cause: 'farthest' },
      { type: 'destinationChosen', destination: 'C' },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(state.destination).toBe('C');
  });
});

describe('一斉夜行カード', () => {
  it('全社長が、それぞれランダムな駅へ移動する', () => {
    // ほかの社長を先に動かし、最後に、使った社長が動く。
    const { state, events } = playWith([0.25, 0.5, 0], [use(0)], holding(NIGHT_TRAIN_ALL));
    expect(positions(state)).toEqual(['A', 'B', 'C']);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'nightTrainAll', usedUp: true },
      { type: 'presidentMoved', president: 1, from: 'S', to: 'B' },
      { type: 'presidentMoved', president: 2, from: 'S', to: 'C' },
      { type: 'presidentMoved', president: 0, from: 'S', to: 'A' },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('ほかの社長は、物件のある駅に着いても物件を買う段階にならない', () => {
    const { state } = playWith([0.25, 0.5, 0], [use(0)], holding(NIGHT_TRAIN_ALL));
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(state.currentIndex).toBe(1);
  });

  it('ほかの社長が偶然目的地に着いた場合も、その社長の到着として扱い、すぐに次の目的地が決まる', () => {
    const before = { ...holding(NIGHT_TRAIN_ALL), destination: 'B' };
    // 社長1は B(目的地)へ。コボルトは、同じ距離の社長0・2から抽選し、値 0 で社長0。
    // 次の目的地は B を除く S・A・C・Z から、値 0.99 で Z。社長2は C、社長0は A へ。
    const { state, events } = playWith([0.25, 0, 0.99, 0.5, 0], [use(0)], before);
    expect(events.slice(1, 6)).toEqual([
      { type: 'presidentMoved', president: 1, from: 'S', to: 'B' },
      { type: 'destinationReached', president: 1, destination: 'B' },
      {
        type: 'moneyChanged',
        president: 1,
        cause: 'destinationReward',
        amount: DESTINATION_REWARD_BASE,
        money: 1000 * MAN + DESTINATION_REWARD_BASE,
      },
      { type: 'koboldMoved', from: null, to: 0, cause: 'farthest' },
      { type: 'destinationChosen', destination: 'Z' },
    ]);
    expect(state.destination).toBe('Z');
    expect(state.presidents.map((p) => p.money)).toEqual([
      1000 * MAN,
      1000 * MAN + DESTINATION_REWARD_BASE,
      1000 * MAN,
    ]);
  });
});

describe('ふっとばしカード', () => {
  it('選んだ社長1人を、ランダムな駅へ移動させる', () => {
    const { state, events } = playWith([0.5], [use(0, 2)], holding(BLOW));
    expect(positions(state)).toEqual(['S', 'S', 'C']);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'blow', usedUp: true },
      { type: 'presidentMoved', president: 2, from: 'S', to: 'C' },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('対象を選ばないと使えない', () => {
    const before = holding(BLOW);
    const { state, events } = playWith([0], [use(0)], before);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'targetRequired' }]);
    expect(state).toEqual(before);
  });

  it.each([0, 3, -1, 0.5])('自分や、いない社長(%s)は対象にできない', (target) => {
    const before = holding(BLOW);
    const { state, events } = playWith([0], [use(0, target)], before);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'invalidTarget' }]);
    expect(state).toEqual(before);
  });
});

describe('一斉ふっとばしカード', () => {
  it('自分以外の全社長を、それぞれランダムな駅へ移動させる', () => {
    const { state, events } = playWith([0, 0.5], [use(0)], holding(BLOW_ALL));
    expect(positions(state)).toEqual(['S', 'A', 'C']);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'blowAll', usedUp: true },
      { type: 'presidentMoved', president: 1, from: 'S', to: 'A' },
      { type: 'presidentMoved', president: 2, from: 'S', to: 'C' },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('使った社長が目的地の駅にいても、到着にはならない', () => {
    const before = { ...holding(BLOW_ALL), destination: 'S' };
    const { state, events } = playWith([0, 0.5], [use(0)], before);
    expect(events.some((e) => e.type === 'destinationReached')).toBe(false);
    expect(state.destination).toBe('S');
  });
});

describe('チャーター機カード', () => {
  it('目的地から数マス以内のランダムなマスへ移動する', () => {
    // 目的地 C から2マス以内は、盤面の順に A・B・C・P。
    const before = { ...holding(CHARTER), destination: 'C' };
    const to = (value: number) => positions(playWith([value, 0, 0], [use(0)], before).state)[0];
    expect([0, 0.25, 0.5, 0.75].map(to)).toEqual(['A', 'B', 'C', 'P']);
  });

  it('着いたマスの効果を受ける(プラスマスなら所持金が増える)', () => {
    const before = { ...holding(CHARTER), destination: 'C' };
    const { events } = playWith([0.75, 0], [use(0)], before);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'charter', usedUp: true },
      { type: 'presidentMoved', president: 0, from: 'S', to: 'P' },
      { type: 'moneyChanged', president: 0, cause: 'plusSquare', amount: 100 * MAN, money: 1100 * MAN },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('偶然目的地に着いた場合も、到着として扱う', () => {
    const before = { ...holding(CHARTER), destination: 'C' };
    const { events } = playWith([0.5, 0], [use(0)], before);
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'C' });
  });

  it('いまいるマスは、移動先の候補にならない', () => {
    // 目的地 A から2マス以内は S・K・A・B・C。S にいるので、候補は K・A・B・C。
    const before = { ...holding(CHARTER), destination: 'A' };
    const to = (value: number) => positions(playWith([value, 0, 0], [use(0)], before).state)[0];
    expect([0, 0.25, 0.5, 0.75].map(to)).toEqual(['K', 'A', 'B', 'C']);
  });
});

describe('信号故障カード', () => {
  it.each([
    { draw: 0, months: 3 },
    { draw: 0.34, months: 4 },
    { draw: 0.99, months: 5 },
  ])('選んだ社長1人を、3〜5か月休みにする(抽選の値 $draw で $months か月)', ({ draw, months }) => {
    const { state, events } = playWith([draw], [use(0, 2)], holding(SIGNAL));
    expect(rests(state)).toEqual([0, 0, months]);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'signal', usedUp: true },
      { type: 'restStarted', president: 2, months },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('対象を選ばないと使えない', () => {
    const { events } = playWith([0], [use(0)], holding(SIGNAL));
    expect(events).toEqual([{ type: 'commandRejected', reason: 'targetRequired' }]);
  });

  it('休みの社長は、番が来ても行動できず、残りの月数が1つ減る', () => {
    // 社長0が、社長1を3か月休みにする。社長1の番は飛ばされて、社長2の番になる。
    const { state, events } = playWith([0], [use(0, 1)], holding(SIGNAL));
    expect(events.slice(-2)).toEqual([
      { type: 'turnSkipped', president: 1, remaining: 2 },
      { type: 'turnStarted', president: 2 },
    ]);
    expect(rests(state)).toEqual([0, 2, 0]);
    expect(state.currentIndex).toBe(2);
    expect(positions(state)).toEqual(['S', 'S', 'S']);
  });

  it('休みの月数だけ番が飛ばされ、そのあとは行動できる', () => {
    let state = playWith([0], [use(0, 1)], holding(SIGNAL)).state;
    const skipped: boolean[] = [];
    for (let month = 0; month < 3; month++) {
      state = playWith([0], moveOne(state), state).state; // 社長2
      const result = playWith([0], moveOne(state), state); // 社長0。このあとが社長1の番。
      state = result.state;
      skipped.push(result.events.some((e) => e.type === 'turnSkipped' && e.president === 1));
    }
    // カードを使った月を含めて3回飛ばされ、4回目の番は行動できる。
    expect(skipped).toEqual([true, true, false]);
    expect(state.currentIndex).toBe(1);
    expect(rests(state)).toEqual([0, 0, 0]);
  });

  it('月の最後の社長が休みなら、飛ばして次の月になる', () => {
    const { state, events } = playWith([0], [use(0, 2), roll, step('A'), confirm], holding(SIGNAL));
    expect(events.slice(-3)).toEqual([
      { type: 'turnSkipped', president: 2, remaining: 2 },
      { type: 'monthStarted', year: 1, month: 5 },
      { type: 'turnStarted', president: 0 },
    ]);
    expect(state.elapsedMonths).toBe(1);
  });

  it('すでに休みの社長には、長いほうの月数が残る', () => {
    const before = holding(SIGNAL);
    const resting: GameState = {
      ...before,
      presidents: before.presidents.map((p, i) => (i === 2 ? { ...p, restMonths: 5 } : p)),
    };
    expect(rests(playWith([0], [use(0, 2)], resting).state)).toEqual([0, 0, 5]);
  });
});

describe('全線運休カード', () => {
  it.each([
    { draw: 0, months: 3 },
    { draw: 0.5, months: 4 },
    { draw: 0.99, months: 5 },
  ])('自分以外の全社長を、同じ月数だけ休みにする(抽選の値 $draw で $months か月)', ({ draw, months }) => {
    // 月数の抽選は1回だけで、2つ目の値(0.99)は使わない。
    const { state, events } = playWith([draw, 0.99], [use(0)], holding(SUSPENSION));
    expect(events.slice(0, 3)).toEqual([
      { type: 'cardUsed', president: 0, card: 'suspension', usedUp: true },
      { type: 'restStarted', president: 1, months },
      { type: 'restStarted', president: 2, months },
    ]);
    // 使った月のうちに、2人とも番が1回飛ばされて、次の月の社長0の番になる。
    expect(rests(state)).toEqual([0, months - 1, months - 1]);
    expect(state.currentIndex).toBe(0);
    expect(state.elapsedMonths).toBe(1);
    expect(state.rngState).toBe(1);
  });
});

describe('休みの進行', () => {
  /** 社長 index に change を当てた状態。 */
  const withPresident = (state: GameState, index: number, change: Partial<GameState['presidents'][number]>) => ({
    ...state,
    presidents: state.presidents.map((p, i) => (i === index ? { ...p, ...change } : p)),
  });

  it('月の最初の社長が休みなら、新しい月になってから番が飛ばされる', () => {
    const before = { ...withPresident(holding(), 0, { restMonths: 2 }), currentIndex: 2 };
    const { state, events } = playWith([0], moveOne(before), before);
    expect(events.slice(-3)).toEqual([
      { type: 'monthStarted', year: 1, month: 5 },
      { type: 'turnSkipped', president: 0, remaining: 1 },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(rests(state)).toEqual([1, 0, 0]);
  });

  it('最後の月に休みの社長がいても、決算をしてゲームが終わる', () => {
    const lastMonth: GameState = { ...holding(SUSPENSION), years: 1, elapsedMonths: 11 };
    const { state, events } = playWith([0], [use(0)], lastMonth);
    expect(events.slice(-4).map((e) => e.type)).toEqual([
      'turnSkipped',
      'turnSkipped',
      'settlementHeld',
      'gameEnded',
    ]);
    expect(state.turn).toEqual({ phase: 'gameOver' });
  });

  it('休みで番が飛ばされた月も、徐行の残りの月数は減る', () => {
    const before = withPresident(holding(), 1, { restMonths: 1, slow: { months: 3, maxFace: 3 } });
    const { state } = playWith([0], moveOne(before), before);
    expect(state.currentIndex).toBe(2);
    expect(state.presidents[1]!.slow).toEqual({ months: 2, maxFace: 3 });
  });
});

describe('休みと決算', () => {
  it('休みの間も、決算の収益は受け取る', () => {
    // 3月(開始から11か月後)。社長1が B の物件(1000万円、10%)を独占したまま、休みになる。
    const before: GameState = { ...holding(SUSPENSION), elapsedMonths: 11, owners: { b1: 1 } };
    const { state, events } = playWith([0], [use(0)], before);
    expect(events.some((e) => e.type === 'settlementHeld')).toBe(true);
    // 収益は 1000万円 × 10% の2倍(独占)で、200万円。
    expect(state.presidents.map((p) => p.money)).toEqual([1000 * MAN, 1200 * MAN, 1000 * MAN]);
  });
});

describe('徐行カード', () => {
  const slowed = () => playWith([0], [use(0, 1)], holding(SLOW));

  it('選んだ社長1人のサイコロの出目を、3か月間、最大3にする', () => {
    const { state, events } = slowed();
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'slow', usedUp: true },
      { type: 'slowStarted', president: 1, months: 3, maxFace: 3 },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(state.presidents.map((p) => p.slow)).toEqual([null, { months: 3, maxFace: 3 }, null]);
  });

  it.each([
    { draw: 0, face: 1 },
    { draw: 0.34, face: 2 },
    { draw: 0.67, face: 3 },
    { draw: 0.99, face: 3 },
  ])('徐行の社長のサイコロは、1〜3の目しか出ない(乱数の値 $draw で $face)', ({ draw, face }) => {
    const { events } = playWith([draw], [roll], slowed().state);
    expect(events).toEqual([{ type: 'diceRolled', value: face, faces: [face] }]);
  });

  it('きっぷのサイコロも、1個ずつ最大3になる', () => {
    const state = slowed().state;
    const withTicket: GameState = {
      ...state,
      rngState: 0,
      presidents: state.presidents.map((p, i) => (i === 1 ? { ...p, hand: [held(EXPRESS)] } : p)),
    };
    const { events } = playWith([0.99, 0.5, 0], [use(0)], withTicket);
    expect(events.at(-1)).toEqual({ type: 'diceRolled', value: 6, faces: [3, 2, 1] });
  });

  it('ほかの社長のサイコロは変わらない', () => {
    const commands = [use(0, 1), roll, step('A'), step('B'), step('C'), confirm, roll];
    const { events } = playWith([0.99], commands, holding(SLOW));
    // 社長1(徐行)は 3、社長2は 6。
    expect(events.filter((e) => e.type === 'diceRolled')).toEqual([
      { type: 'diceRolled', value: 3, faces: [3] },
      { type: 'diceRolled', value: 6, faces: [6] },
    ]);
  });

  it('対象の社長の番が3回終わると、もとに戻る', () => {
    let state = slowed().state;
    const remaining: (number | null)[] = [];
    for (let turn = 0; turn < 9; turn++) {
      const mine = state.currentIndex === 1;
      state = playWith([0], moveOne(state), state).state;
      if (mine) remaining.push(state.presidents[1]!.slow?.months ?? null);
    }
    expect(remaining).toEqual([2, 1, null]);
  });
});

describe('債務免除カード', () => {
  const withMoney = (money: number): GameState => {
    const state = holding(DEBT_RELIEF);
    return { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, money } : p)) };
  };

  it('自分の借金を帳消しにして、番が終わる', () => {
    const { state, events } = playWith([0], [use(0)], withMoney(-500 * MAN));
    expect(state.presidents[0]!.money).toBe(0);
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'debtRelief', usedUp: true },
      { type: 'moneyChanged', president: 0, cause: 'debtCleared', amount: 500 * MAN, money: 0 },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it.each([0, 1000 * MAN])('借金がないとき(所持金 %i円)は使えない', (money) => {
    const before = withMoney(money);
    const { state, events } = playWith([0], [use(0)], before);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'noDebt' }]);
    expect(state).toEqual(before);
  });
});

describe('新しいゲーム', () => {
  it('どの社長も、休みでも徐行でもない', () => {
    const state = newGame(threePresidents, 0, board);
    expect(rests(state)).toEqual([0, 0, 0]);
    expect(state.presidents.map((p) => p.slow)).toEqual([null, null, null]);
  });
});
