import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, Property } from '../board/types';
import { cardUseProblem, type HeldCard } from './cards';
import { buyingPriceOf, ownerOf, totalAssets, type Command, type GameState } from './engine';
import { confirm, diceSequence, newGame, play, REMOTE_STATION, roll, step, twoPresidents } from './testing';

const MAN = 10_000;

const property = (id: string, price: number): Property => ({
  id,
  name: id,
  industry: 'commerce',
  price,
  ratePercent: 10,
  description: '',
});

/** 割引カード: 今いる駅で、1件を半額で買える。 */
const DISCOUNT: CardDefinition = {
  id: 'discount',
  name: '割引カード',
  description: '1件を半額で買える',
  effect: { kind: 'discount', percentOff: 50, limit: 1 },
  weight: 1,
  price: 100 * MAN,
};
/** 見本市カード: 今いる駅で、持ち主のいない物件を2割引で何件でも買える。 */
const FAIR: CardDefinition = {
  id: 'fair',
  name: '見本市カード',
  description: '2割引で何件でも買える',
  effect: { kind: 'discount', percentOff: 20 },
  weight: 1,
};
/** 1マスきっぷ: 割引のカードでないカード。 */
const ONE_STEP: CardDefinition = {
  id: 'one-step',
  name: '1マスきっぷ',
  description: '1マス進む',
  effect: { kind: 'steps', steps: 1 },
  weight: 1,
};

/**
 * 割引のカードを試す盤面。
 *
 *   S(開始駅。物件とカード売り場) - X(プラスマス)
 *   Z(目的地。どこともつながっていない駅)
 *
 * S の物件は s1(1000万円)、s2(500万円)、s3(300万円)、s4(30万円)。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    {
      id: 'S',
      kind: 'station',
      lat: 0,
      lon: 0,
      nameKana: 'S',
      nameEn: 'S',
      properties: [
        property('s1', 1000 * MAN),
        property('s2', 500 * MAN),
        property('s3', 300 * MAN),
        property('s4', 30 * MAN),
      ],
      cardShop: true,
    },
    { id: 'X', kind: 'plus', lat: 0, lon: 0 },
    { id: REMOTE_STATION, kind: 'station', lat: 0, lon: 0, nameKana: 'Z', nameEn: 'Z', properties: [] },
  ],
  links: [{ a: 'S', b: 'X' }],
  squareAmounts: {
    plus: monthly(() => [10 * MAN]),
    minus: monthly(() => [10 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [DISCOUNT, FAIR, ONE_STEP],
  kobold: noMischief,
};

const held = (card: CardDefinition): HeldCard => ({ card: card.id, remainingUses: 1 });

/** 最初の番の社長が、開始駅で hand を手札に持ち、money 円を持っている、新しいゲーム。 */
const holding = (hand: CardDefinition[], money = 1000 * MAN): GameState => {
  const state = newGame(twoPresidents, 0, board);
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, hand: hand.map(held), money } : p)),
  };
};

/** hand を持った最初の番の社長が、開始駅に止まって、物件を買う途中の状態。 */
const buying = (hand: CardDefinition[], money = 1000 * MAN): GameState => ({
  ...holding(hand, money),
  turn: { phase: 'buying' },
});

const run = (commands: Command[], from: GameState) => play(diceSequence(1), commands, from, board);

const use: Command = { type: 'useCard', index: 0 };
const useAt = (index: number): Command => ({ type: 'useCard', index });
const buy = (...properties: string[]): Command => ({ type: 'buyProperties', properties });
const finishBuying: Command = { type: 'finishBuying' };

describe('割引カード', () => {
  it('駅に止まって物件を買う途中に使うと、この駅の物件を割引で買えるようになる', () => {
    // プラスマス X から1マス進んで、開始駅 S に止まる。
    const onPlus: GameState = {
      ...holding([DISCOUNT]),
      presidents: holding([DISCOUNT]).presidents.map((p, i) => (i === 0 ? { ...p, position: 'X' } : p)),
    };
    const stopped = run([roll, step('S'), confirm], onPlus).state;
    expect(stopped.turn).toEqual({ phase: 'buying' });
    const { state, events } = run([use], stopped);
    expect(state.turn).toEqual({ phase: 'buying', discount: { percentOff: 50, remaining: 1 } });
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'discount', usedUp: true },
      { type: 'discountOffered', president: 0, station: 'S', percentOff: 50, limit: 1 },
    ]);
    expect(state.presidents[0]!.hand).toEqual([]);
  });

  it('1件を半額で買ったあとも、続けて定価で買える', () => {
    const { state, events } = run([use, buy('s1'), buy('s2')], buying([DISCOUNT], 1500 * MAN));
    expect(events.filter((e) => e.type === 'propertyBought').map((e) => e.price)).toEqual([
      500 * MAN,
      500 * MAN,
    ]);
    expect(state.turn).toEqual({ phase: 'buying' });
    expect(state.presidents[0]!.money).toBe(500 * MAN);
  });

  it('定価で買ったあとでも、持ち主のいない物件が残っていれば使える', () => {
    const { events } = run([buy('s4'), use, buy('s1')], buying([DISCOUNT]));
    expect(events.filter((e) => e.type === 'propertyBought').map((e) => e.price)).toEqual([
      30 * MAN,
      500 * MAN,
    ]);
  });

  it('半額で買った物件も、総資産には定価で数える', () => {
    const { state } = run([use, buy('s1')], buying([DISCOUNT]));
    // 所持金 500万円 + 物件の定価 1000万円。
    expect(totalAssets(board, state, 0)).toBe(1500 * MAN);
  });

  it('半額に10万円未満の端数が出たら、四捨五入する', () => {
    const offered = run([use], buying([DISCOUNT])).state;
    // 30万円の半額は 15万円で、四捨五入して 20万円。
    expect(buyingPriceOf(offered, property('s4', 30 * MAN))).toBe(20 * MAN);
    expect(buyingPriceOf(buying([]), property('s4', 30 * MAN))).toBe(30 * MAN);
  });

  it('定価では買えない物件も、半額で足りれば買える', () => {
    const { state } = run([use, buy('s1')], buying([DISCOUNT], 500 * MAN));
    expect(ownerOf(state, 's1')).toBe(0);
    expect(state.presidents[0]!.money).toBe(0);
  });

  it('2件は割引で買えない', () => {
    const offered = run([use], buying([DISCOUNT]));
    const { state, events } = run([buy('s2', 's3')], offered.state);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'discountLimit' }]);
    expect(state).toBe(offered.state);
  });

  it('購入を終えると、止まった駅のカード売り場が開く', () => {
    const { state, events } = run([use, buy('s1'), finishBuying], buying([DISCOUNT]));
    expect(events.some((e) => e.type === 'cardShopOpened')).toBe(true);
    expect(state.turn.phase).toBe('shopping');
  });

  it('割引は、その番だけ。次に駅で買うときは定価に戻る', () => {
    const { state } = run([use, buy('s1')], buying([DISCOUNT]));
    expect(buyingPriceOf(state, property('s2', 500 * MAN))).toBe(500 * MAN);
  });
});

describe('見本市カード', () => {
  it('持ち主のいない物件を、2割引で何件でも買える', () => {
    const { state, events } = run([use, buy('s1', 's2'), buy('s3')], buying([FAIR], 3000 * MAN));
    expect(events.filter((e) => e.type === 'propertyBought').map((e) => e.price)).toEqual([
      800 * MAN,
      400 * MAN,
      240 * MAN,
    ]);
    expect(state.presidents[0]!.money).toBe(1560 * MAN);
    // 買っても、購入を終えるまで割引は続く。
    expect(state.turn).toEqual({ phase: 'buying', discount: { percentOff: 20, remaining: null } });
    expect(totalAssets(board, state, 0)).toBe((1560 + 1800) * MAN);
  });

  it('持ち主のいる物件は買えない', () => {
    const owned: GameState = { ...buying([FAIR]), owners: { s3: 1 } };
    const offered = run([use], owned);
    expect(run([buy('s3')], offered.state).events).toEqual([
      { type: 'commandRejected', reason: 'alreadyOwned' },
    ]);
  });
});

describe('割引のカードを使えるとき', () => {
  it('サイコロを振る前には使えず、カードは手札に残る', () => {
    for (const card of [DISCOUNT, FAIR]) {
      const before = holding([card]);
      const { state, events } = run([use], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'onlyWhileBuying' }]);
      expect(state).toBe(before);
      expect(cardUseProblem(board, before, card)).toBe('onlyWhileBuying');
    }
  });

  it('割引で買っている間は、別の割引のカードを重ねて使えない', () => {
    const offered = run([use], buying([FAIR, DISCOUNT])).state;
    expect(run([useAt(0)], offered).events).toEqual([{ type: 'commandRejected', reason: 'discountActive' }]);
  });

  it('割引を使い切ったあとなら、別の割引のカードを使える', () => {
    const { state } = run([use, buy('s1'), use], buying([DISCOUNT, FAIR], 3000 * MAN));
    expect(state.turn).toEqual({ phase: 'buying', discount: { percentOff: 20, remaining: null } });
  });

  it('物件を買う途中に、割引のカードでないカードは使えない', () => {
    const before = buying([ONE_STEP]);
    const { state, events } = run([use], before);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notDiscountCard' }]);
    expect(state).toBe(before);
  });

  it('持ち主のいない物件がなければ使えず、カードは手札に残る', () => {
    for (const card of [DISCOUNT, FAIR]) {
      const before: GameState = { ...buying([card]), owners: { s1: 1, s2: 1, s3: 0, s4: 1 } };
      const { state, events } = run([use], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'nothingToBuy' }]);
      expect(state).toBe(before);
    }
  });

  it('1件でも残っていれば使える', () => {
    const oneLeft: GameState = { ...buying([FAIR]), owners: { s1: 1, s2: 1, s3: 0 } };
    expect(cardUseProblem(board, oneLeft, FAIR)).toBeNull();
  });
});
