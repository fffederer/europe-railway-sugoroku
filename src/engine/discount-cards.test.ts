import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, Property } from '../board/types';
import { cardUseProblem, type HeldCard } from './cards';
import { buyingPriceOf, ownerOf, totalAssets, type Command, type GameState } from './engine';
import { diceSequence, newGame, play, REMOTE_STATION, twoPresidents } from './testing';

const MAN = 10_000;

const property = (id: string, price: number): Property => ({
  id,
  name: id,
  industry: 'commerce',
  price,
  ratePercent: 10,
  description: '',
  source: '',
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
      cardShop: ['discount'],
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
  cards: [DISCOUNT, FAIR],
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

const run = (commands: Command[], from: GameState) => play(diceSequence(1), commands, from, board);

const use: Command = { type: 'useCard', index: 0 };
const buy = (...properties: string[]): Command => ({ type: 'buyProperties', properties });
const finishBuying: Command = { type: 'finishBuying' };

describe('割引カード', () => {
  it('使うと、今いる駅の物件を買う段階になる', () => {
    const { state, events } = run([use], holding([DISCOUNT]));
    expect(state.turn).toEqual({ phase: 'buying', discount: { percentOff: 50, remaining: 1 } });
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'discount', usedUp: true },
      { type: 'discountOffered', president: 0, station: 'S', percentOff: 50, limit: 1 },
    ]);
    expect(state.presidents[0]!.hand).toEqual([]);
  });

  it('物件1件を半額で買え、買うと番が終わる', () => {
    const { state, events } = run([use, buy('s1')], holding([DISCOUNT]));
    expect(ownerOf(state, 's1')).toBe(0);
    expect(state.presidents[0]!.money).toBe(500 * MAN);
    expect(events).toContainEqual({
      type: 'propertyBought',
      president: 0,
      property: 's1',
      price: 500 * MAN,
      money: 500 * MAN,
    });
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('半額で買った物件も、総資産には定価で数える', () => {
    const { state } = run([use, buy('s1')], holding([DISCOUNT]));
    // 所持金 500万円 + 物件の定価 1000万円。
    expect(totalAssets(board, state, 0)).toBe(1500 * MAN);
  });

  it('半額に10万円未満の端数が出たら、四捨五入する', () => {
    const offered = run([use], holding([DISCOUNT])).state;
    // 30万円の半額は 15万円で、四捨五入して 20万円。
    expect(buyingPriceOf(offered, property('s4', 30 * MAN))).toBe(20 * MAN);
    expect(buyingPriceOf(holding([]), property('s4', 30 * MAN))).toBe(30 * MAN);
  });

  it('定価では買えない物件も、半額で足りれば買える', () => {
    const { state } = run([use, buy('s1')], holding([DISCOUNT], 500 * MAN));
    expect(ownerOf(state, 's1')).toBe(0);
    expect(state.presidents[0]!.money).toBe(0);
  });

  it('2件は買えない', () => {
    const offered = run([use], holding([DISCOUNT]));
    const { state, events } = run([buy('s2', 's3')], offered.state);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'discountLimit' }]);
    expect(state).toBe(offered.state);
  });

  it('買わずに終えることもでき、カードはなくなる', () => {
    const { state, events } = run([use, finishBuying], holding([DISCOUNT]));
    expect(state.owners).toEqual({});
    expect(state.presidents[0]!.hand).toEqual([]);
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('カードで買ったあとは、カード売り場は開かない', () => {
    const { events } = run([use, finishBuying], holding([DISCOUNT]));
    expect(events.some((e) => e.type === 'cardShopOpened')).toBe(false);
  });

  it('割引は、その番だけ。次に駅で買うときは定価に戻る', () => {
    const { state } = run([use, buy('s1')], holding([DISCOUNT]));
    expect(buyingPriceOf(state, property('s2', 500 * MAN))).toBe(500 * MAN);
  });
});

describe('見本市カード', () => {
  it('持ち主のいない物件を、2割引で何件でも買える', () => {
    const { state, events } = run([use, buy('s1', 's2'), buy('s3')], holding([FAIR], 3000 * MAN));
    expect(events.filter((e) => e.type === 'propertyBought').map((e) => e.price)).toEqual([
      800 * MAN,
      400 * MAN,
      240 * MAN,
    ]);
    expect(state.presidents[0]!.money).toBe(1560 * MAN);
    // 買っても、購入を終えるまで番は続く。
    expect(state.turn).toEqual({ phase: 'buying', discount: { percentOff: 20, remaining: null } });
    expect(totalAssets(board, state, 0)).toBe((1560 + 1800) * MAN);
  });

  it('購入を終えると、次の社長の番になる', () => {
    const { events } = run([use, buy('s3'), finishBuying], holding([FAIR]));
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('持ち主のいる物件は買えない', () => {
    const owned: GameState = { ...holding([FAIR]), owners: { s3: 1 } };
    const offered = run([use], owned);
    expect(run([buy('s3')], offered.state).events).toEqual([
      { type: 'commandRejected', reason: 'alreadyOwned' },
    ]);
  });

  it('今いる駅が目的地でも、到着にはならず、目的地は変わらない', () => {
    // 前の番から目的地の駅にいる(ほかの社長が着いたあと、いまいる駅が次の目的地に決まった)。
    const atDestination: GameState = { ...holding([FAIR]), destination: 'S' };
    const { state, events } = run([use, buy('s3'), finishBuying], atDestination);
    expect(state.destination).toBe('S');
    expect(events.some((e) => e.type === 'destinationReached' || e.type === 'destinationChosen')).toBe(
      false,
    );
  });
});

describe('持ち主のいない物件がない駅では', () => {
  const soldOut = (card: CardDefinition): GameState => ({
    ...holding([card]),
    owners: { s1: 1, s2: 1, s3: 0, s4: 1 },
  });

  it('割引カードも見本市カードも使えず、カードは手札に残る', () => {
    for (const card of [DISCOUNT, FAIR]) {
      const before = soldOut(card);
      const { state, events } = run([use], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'nothingToBuy' }]);
      expect(state).toBe(before);
    }
  });

  it('使えないことが、使う前に分かる', () => {
    expect(cardUseProblem(board, soldOut(FAIR), FAIR)).toBe('nothingToBuy');
  });

  it('1件でも残っていれば使える', () => {
    const oneLeft: GameState = { ...holding([FAIR]), owners: { s1: 1, s2: 1, s3: 0 } };
    expect(cardUseProblem(board, oneLeft, FAIR)).toBeNull();
  });
});

describe('駅以外のマスでは', () => {
  const onPlusSquare = (card: CardDefinition): GameState => {
    const state = holding([card]);
    return {
      ...state,
      presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, position: 'X' } : p)),
    };
  };

  it('割引カードも見本市カードも使えない', () => {
    for (const card of [DISCOUNT, FAIR]) {
      const before = onPlusSquare(card);
      const { state, events } = run([use], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notAtStation' }]);
      expect(state).toBe(before);
    }
  });

  it('使えないことが、使う前に分かる', () => {
    expect(cardUseProblem(board, onPlusSquare(DISCOUNT), DISCOUNT)).toBe('notAtStation');
    expect(cardUseProblem(board, onPlusSquare(FAIR), FAIR)).toBe('notAtStation');
    expect(cardUseProblem(board, holding([DISCOUNT]), DISCOUNT)).toBeNull();
  });
});
