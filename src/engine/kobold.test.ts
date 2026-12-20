import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import {
  MAN,
  type Board,
  type CardDefinition,
  type MischiefDefinition,
  type Property,
  type Square,
} from '../board/types';
import { koboldOnTheWay, type GameSetup, type GameState, type President } from './engine';
import { confirm, diceSequence, newGame, play, REMOTE_STATION, roll, step, valueSequence } from './testing';

const property = (id: string, price: number): Property => ({
  id,
  name: id,
  industry: 'food',
  price,
  ratePercent: 10,
  description: '説明',
});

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

const FAIRY = card('fairy', { kind: 'passKobold' });
const BLOW = card('blow', { kind: 'warp', target: 'one' });
const NIGHT_TRAIN = card('nightTrain', { kind: 'warp', target: 'self' });

/**
 * 盤面。駅は S・A・B・C・D・Z の順に並ぶ(ランダムな駅の抽選は、この順)。
 *
 *   S(開始駅) - A - B(物件 b1・b2) - C - D
 *   Z(どこともつながっていない駅)
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    station('A'),
    station('B', [property('b1', 1000 * MAN), property('b2', 2000 * MAN)]),
    station('C'),
    station('D'),
    station(REMOTE_STATION),
  ],
  links: [
    { a: 'S', b: 'A' },
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
    { a: 'C', b: 'D' },
  ],
  squareAmounts: {
    plus: monthly(() => [100 * MAN]),
    minus: monthly(() => [100 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [FAIRY, BLOW, NIGHT_TRAIN],
  kobold: noMischief,
};

/** 悪さの表を差し替えた盤面。 */
const withMischiefs = (...mischiefs: MischiefDefinition[]): Board => ({ ...board, kobold: { mischiefs } });

const threePresidents: GameSetup = {
  presidents: [
    { name: 'あか', color: 'red' },
    { name: 'あお', color: 'blue' },
    { name: 'みどり', color: 'green' },
  ],
  years: 5,
};

/**
 * 社長3人が positions のマスにいるゲーム。番は社長0。目的地は、だれも着けない駅。
 * presidents で、社長ごとの状態(所持金、手札、休み)を上書きする。
 */
const game = (
  positions: [string, string, string],
  rest: Partial<GameState> = {},
  presidents: Partial<President>[] = [],
): GameState => {
  const state = newGame(threePresidents, 0, board);
  return {
    ...state,
    ...rest,
    presidents: state.presidents.map((p, i) => ({ ...p, position: positions[i]!, ...presidents[i] })),
  };
};

describe('コボルトが付く相手', () => {
  it('最初は、誰にも付いていない', () => {
    expect(newGame(threePresidents, 0, board).kobold).toBeNull();
  });

  it('誰かが目的地に到着すると、到着された目的地から最も遠い社長に付く', () => {
    // 目的地 A からのマス数は、社長1(B)が 1、社長2(D)が 3。
    const { state, events } = play(
      diceSequence(1),
      [roll, step('A'), confirm],
      game(['S', 'B', 'D'], { destination: 'A' }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events).toContainEqual({ type: 'koboldMoved', from: null, to: 2, cause: 'farthest' });
  });

  it('同じ距離なら抽選する', () => {
    // 社長1・2はどちらも D。乱数は、サイコロ(値 0 は出目1)、コボルトの抽選の順に使う。
    const attached = (draw: number) =>
      play(
        valueSequence(0, draw),
        [roll, step('A'), confirm],
        game(['S', 'D', 'D'], { destination: 'A' }),
        board,
      ).state.kobold;
    expect([0, 0.49, 0.5, 0.99].map(attached)).toEqual([1, 1, 2, 2]);
  });

  it('到着した社長には付かない', () => {
    // 全員が目的地にいても(社長1・2は、目的地に決まる前から B にいた)、到着した社長0には付かない。
    const { state } = play(
      valueSequence(0.2, 0),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'B', 'B'], { destination: 'B' }),
      board,
    );
    expect(state.kobold).toBe(1);
  });

  it('付いていた社長がまた最も遠ければ、その社長に付いたままになる', () => {
    const { state, events } = play(
      diceSequence(1),
      [roll, step('A'), confirm],
      game(['S', 'B', 'D'], { destination: 'A', kobold: 2 }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events).toContainEqual({ type: 'koboldMoved', from: 2, to: 2, cause: 'farthest' });
  });

  it('付いていた社長が到着すると、最も遠い社長に移る', () => {
    const { state, events } = play(
      diceSequence(1),
      [roll, step('A'), confirm],
      game(['S', 'B', 'D'], { destination: 'A', kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events).toContainEqual({ type: 'koboldMoved', from: 0, to: 2, cause: 'farthest' });
  });

  it('カードの効果で、番でない社長が偶然到着したときも付く', () => {
    // ふっとばしカードで、社長1が A から D(目的地)へ。D から最も遠いのは、S にいる社長0。
    const { state, events } = play(
      valueSequence(0.7, 0),
      [{ type: 'useCard', index: 0, target: 1 }],
      game(['S', 'A', 'C'], { destination: 'D' }, [{ hand: [{ card: 'blow', remainingUses: 1 }] }]),
      board,
    );
    expect(events).toContainEqual({ type: 'destinationReached', president: 1, destination: 'D' });
    expect(state.kobold).toBe(0);
  });
});

/** 社長0が出目1で S から A へ進んで止まり、番を終える。乱数の最初の値は 0(出目1)にすること。 */
const moveToA = [roll, step('A'), confirm];

const SELL: MischiefDefinition = { effect: { kind: 'sellProperty' }, weight: 1 };
const TAKE: MischiefDefinition = { effect: { kind: 'takeMoney', percents: [10, 30] }, weight: 1 };
const DISCARD: MischiefDefinition = { effect: { kind: 'discardCard' }, weight: 1 };
const NOTHING: MischiefDefinition = { effect: { kind: 'nothing' }, weight: 1 };
const FIND: MischiefDefinition = { effect: { kind: 'findMoney', amounts: [50 * MAN, 100 * MAN] }, weight: 1 };

const mischiefs = (events: { type: string }[]) => events.filter((e) => e.type === 'koboldMischief');

describe('コボルトの悪さ', () => {
  it('付いている社長の番の終わりに、1つ起きる', () => {
    const { state, events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }),
      withMischiefs(NOTHING),
    );
    expect(events.slice(-2)).toEqual([
      { type: 'koboldMischief', president: 0, outcome: { kind: 'nothing' } },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(state.kobold).toBe(0);
  });

  it('付いていない社長の番の終わりには、起きない', () => {
    const { events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 1 }),
      withMischiefs(NOTHING),
    );
    expect(mischiefs(events)).toEqual([]);
  });

  it('物件を1件抽選して、定価の半額で売る。売った物件は持ち主なしに戻る', () => {
    // 乱数は、サイコロ、悪さの抽選、売る物件の抽選(値 0.99 は b2)の順に使う。b2 は定価 2000万円。
    const { state, events } = play(
      valueSequence(0, 0, 0.99),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0, owners: { b1: 0, b2: 0 } }),
      withMischiefs(SELL),
    );
    expect(events).toContainEqual({
      type: 'koboldMischief',
      president: 0,
      outcome: { kind: 'propertySold', property: 'b2', price: 1000 * MAN, money: 2000 * MAN },
    });
    expect(events).toContainEqual({ type: 'monopolyLost', president: 0, station: 'B' });
    expect(state.owners).toEqual({ b1: 0 });
    expect(state.presidents[0]!.money).toBe(2000 * MAN);
  });

  it('所持金のうち、抽選した割合を持ち出す。10万円未満は四捨五入する', () => {
    // 値 0.99 は 30%。1010万円の 30% は 303万円で、300万円になる。
    const { state, events } = play(
      valueSequence(0, 0, 0.99),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }, [{ money: 1010 * MAN }]),
      withMischiefs(TAKE),
    );
    expect(events).toContainEqual({
      type: 'koboldMischief',
      president: 0,
      outcome: { kind: 'moneyTaken', amount: 300 * MAN, money: 710 * MAN },
    });
    expect(state.presidents[0]!.money).toBe(710 * MAN);
  });

  it('少ない所持金からも、10万円は持ち出す', () => {
    // 値 0 は 10%。20万円の 10% は 2万円だが、10万円を持ち出す。
    const { state } = play(
      valueSequence(0, 0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }, [{ money: 20 * MAN }]),
      withMischiefs(TAKE),
    );
    expect(state.presidents[0]!.money).toBe(10 * MAN);
  });

  it('手札を1枚抽選して捨てる', () => {
    const hand = [
      { card: 'fairy', remainingUses: 1 },
      { card: 'blow', remainingUses: 1 },
    ];
    const { state, events } = play(
      valueSequence(0, 0, 0.99),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }, [{ hand }]),
      withMischiefs(DISCARD),
    );
    expect(events).toContainEqual({
      type: 'koboldMischief',
      president: 0,
      outcome: { kind: 'cardDiscarded', card: 'blow' },
    });
    expect(state.presidents[0]!.hand).toEqual([{ card: 'fairy', remainingUses: 1 }]);
  });

  it('たまに、少額を拾ってくる', () => {
    // 値 0.99 は 100万円。
    const { state, events } = play(
      valueSequence(0, 0, 0.99),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }),
      withMischiefs(FIND),
    );
    expect(events).toContainEqual({
      type: 'koboldMischief',
      president: 0,
      outcome: { kind: 'moneyFound', amount: 100 * MAN, money: 1100 * MAN },
    });
    expect(state.presidents[0]!.money).toBe(1100 * MAN);
  });

  it('どの悪さになるかは、出やすさの割合で抽選する', () => {
    // 何もしない 1 : 拾ってくる 3。
    const board13 = withMischiefs(NOTHING, { ...FIND, weight: 3 });
    const kind = (draw: number) => {
      const { events } = play(valueSequence(0, draw, 0), moveToA, game(['S', 'S', 'S'], { kobold: 0 }), board13);
      const event = events.find((e) => e.type === 'koboldMischief');
      return event?.type === 'koboldMischief' ? event.outcome.kind : null;
    };
    expect([0, 0.24, 0.25, 0.99].map(kind)).toEqual(['nothing', 'nothing', 'moneyFound', 'moneyFound']);
  });

  it('起こせない悪さ(物件がない、所持金がない、手札がない)は、抽選の候補にならない', () => {
    const { events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }, [{ money: 0 }]),
      withMischiefs(SELL, TAKE, DISCARD, NOTHING),
    );
    expect(mischiefs(events)).toEqual([
      { type: 'koboldMischief', president: 0, outcome: { kind: 'nothing' } },
    ]);
  });

  it('借金のある社長からは、持ち出さない', () => {
    const { state, events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 0 }, [{ money: -500 * MAN }]),
      withMischiefs(TAKE),
    );
    expect(mischiefs(events)).toEqual([]);
    expect(state.presidents[0]!.money).toBe(-500 * MAN);
  });

  it('物件の購入を終えた番の終わりにも起きる', () => {
    const { events } = play(
      valueSequence(0.2, 0),
      [roll, step('A'), step('B'), confirm, { type: 'finishBuying' }],
      game(['S', 'S', 'S'], { kobold: 0 }),
      withMischiefs(NOTHING),
    );
    expect(mischiefs(events)).toHaveLength(1);
  });

  it('休みの社長にも、番が飛ばされるたびに起きる', () => {
    // 社長1は休み。社長0の番が終わると、社長1の番が飛ばされ、悪さが起きて、社長2の番になる。
    const { state, events } = play(
      valueSequence(0, 0, 0),
      moveToA,
      game(['S', 'S', 'S'], { kobold: 1 }, [{}, { restMonths: 2 }]),
      withMischiefs(FIND),
    );
    expect(events.slice(-3)).toEqual([
      { type: 'turnSkipped', president: 1, remaining: 1 },
      {
        type: 'koboldMischief',
        president: 1,
        outcome: { kind: 'moneyFound', amount: 50 * MAN, money: 1050 * MAN },
      },
      { type: 'turnStarted', president: 2 },
    ]);
    expect(state.presidents[1]!.money).toBe(1050 * MAN);
  });

  it('悪さの表が空の盤面では、起きない', () => {
    const { events } = play(valueSequence(0), moveToA, game(['S', 'S', 'S'], { kobold: 0 }), board);
    expect(mischiefs(events)).toEqual([]);
  });
});

describe('コボルトの移り方', () => {
  it('付いている社長が、止まったマスにいる社長に移す', () => {
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'C', 'B'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events).toContainEqual({ type: 'koboldMoved', from: 0, to: 2, cause: 'passed' });
  });

  it('経路の途中ですれ違った社長に移す', () => {
    const { state } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'A', 'D'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(1);
  });

  it('相手が複数いるときは、確定した経路の上で最初にすれ違った社長に移す', () => {
    // 経路は S → A → B。A に社長2、B に社長1がいる。
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'B', 'A'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events.filter((e) => e.type === 'koboldMoved')).toHaveLength(1);
  });

  it('同じマスに複数の社長がいてすれ違うと、次に番が来る社長に移す', () => {
    // 経路は S → A → B。A に社長1と社長2がいる。
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'A', 'A'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(1);
    expect(events.filter((e) => e.type === 'koboldMoved')).toHaveLength(1);
  });

  it('同じマスに複数の社長がいて、そこに止まると、次に番が来る社長に移す', () => {
    const { state } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'B', 'B'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(1);
  });

  it('次に番が来る社長は、月をまたいで数える(2番目の社長からは、1番目より3番目が先)', () => {
    const { state } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['B', 'S', 'B'], { kobold: 1, currentIndex: 1 }),
      board,
    );
    expect(state.kobold).toBe(2);
  });

  it('3番目の社長からは、月をまたいで1番目の社長が先', () => {
    const { state } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['B', 'B', 'S'], { kobold: 2, currentIndex: 2 }),
      board,
    );
    expect(state.kobold).toBe(0);
  });

  it('やり直して通らなかったマスの社長には移らない', () => {
    // C から B へ進んで戻り、D へ進む。B にいる社長1とは、すれ違っていない。
    const { state } = play(
      diceSequence(1),
      [roll, step('B'), step('C'), step('D'), confirm],
      game(['C', 'B', 'S'], { kobold: 0 }),
      board,
    );
    expect(state.kobold).toBe(0);
  });

  it('移動を始めたマスにいる社長には移らない', () => {
    const { state } = play(diceSequence(1), moveToA, game(['S', 'S', 'D'], { kobold: 0 }), board);
    expect(state.kobold).toBe(0);
  });

  it('付いていない社長が、付いている社長のいるマスに止まると、止まった社長に移る', () => {
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'C', 'B'], { kobold: 2 }),
      board,
    );
    expect(state.kobold).toBe(0);
    expect(events).toContainEqual({ type: 'koboldMoved', from: 2, to: 0, cause: 'passed' });
  });

  it('付いていない社長が、付いている社長とすれ違うと、すれ違った社長に移り、その番の終わりに悪さが起きる', () => {
    const { state, events } = play(
      valueSequence(0.2, 0),
      [roll, step('A'), step('B'), confirm, { type: 'finishBuying' }],
      game(['S', 'A', 'D'], { kobold: 1 }),
      withMischiefs(NOTHING),
    );
    expect(state.kobold).toBe(0);
    expect(mischiefs(events)).toEqual([
      { type: 'koboldMischief', president: 0, outcome: { kind: 'nothing' } },
    ]);
  });

  it('すれ違って受け取ったコボルトを、その先で出会った社長に移す', () => {
    // 経路は S → A → B。A で社長1から受け取り、B にいる社長2に移す。
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('B'), confirm],
      game(['S', 'A', 'B'], { kobold: 1 }),
      board,
    );
    expect(state.kobold).toBe(2);
    expect(events.filter((e) => e.type === 'koboldMoved')).toEqual([
      { type: 'koboldMoved', from: 1, to: 0, cause: 'passed' },
      { type: 'koboldMoved', from: 0, to: 2, cause: 'passed' },
    ]);
  });

  it('移動を確定するまでは移らず、出来事も返らない。確定すると移る', () => {
    const before = play(diceSequence(1), [roll, step('A')], game(['S', 'A', 'D'], { kobold: 0 }), board);
    expect(before.state.kobold).toBe(0);
    expect(before.events.some((e) => e.type === 'koboldMoved')).toBe(false);
    const after = play(diceSequence(1), [confirm], before.state, board);
    expect(after.state.kobold).toBe(1);
    expect(after.events.slice(0, 2)).toEqual([
      { type: 'moveConfirmed', president: 0, from: 'S', to: 'A' },
      { type: 'koboldMoved', from: 0, to: 1, cause: 'passed' },
    ]);
  });

  it('移動中は、いまの経路で確定したら誰に付くかが分かる', () => {
    const { state } = play(diceSequence(2), [roll, step('A')], game(['S', 'A', 'D'], { kobold: 0 }), board);
    expect(koboldOnTheWay(state)).toBe(1);
  });

  it('来た道を戻って1歩を取り消すと、その1歩で移るはずだったコボルトは、元の社長のままになる', () => {
    const { state, events } = play(
      diceSequence(2),
      [roll, step('A'), step('S')],
      game(['S', 'A', 'D'], { kobold: 0 }),
      board,
    );
    expect(koboldOnTheWay(state)).toBe(0);
    expect(events.some((e) => e.type === 'koboldMoved')).toBe(false);
  });

  it('1歩を取り消しても、その前の歩で移る分は残る', () => {
    // S → A(社長1に移す)→ B と進み、B への1歩だけを取り消す。
    const { state } = play(
      diceSequence(3),
      [roll, step('A'), step('B'), step('A')],
      game(['S', 'A', 'D'], { kobold: 0 }),
      board,
    );
    expect(koboldOnTheWay(state)).toBe(1);
  });

  it('移動中でなければ、いま付いている社長がそのまま分かる', () => {
    expect(koboldOnTheWay(game(['S', 'A', 'D'], { kobold: 2 }))).toBe(2);
    expect(koboldOnTheWay(game(['S', 'A', 'D']))).toBeNull();
  });

  it('付いていない社長が、カードの効果で移動した先に付いている社長がいると、移動した社長に移る', () => {
    const { state } = play(
      valueSequence(0.2),
      [{ type: 'useCard', index: 0 }],
      game(['S', 'D', 'B'], { kobold: 2 }, [{ hand: [{ card: 'nightTrain', remainingUses: 1 }] }]),
      board,
    );
    expect(state.kobold).toBe(0);
  });

  it('移したあとの番の終わりには、悪さは起きない', () => {
    const { events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'A', 'D'], { kobold: 0 }),
      withMischiefs(NOTHING),
    );
    expect(mischiefs(events)).toEqual([]);
  });

  it('休みの社長にも移り、その月の飛ばされた番から悪さが起きる', () => {
    const { state, events } = play(
      valueSequence(0, 0),
      moveToA,
      game(['S', 'A', 'D'], { kobold: 0 }, [{}, { restMonths: 2 }]),
      withMischiefs(NOTHING),
    );
    expect(state.kobold).toBe(1);
    expect(mischiefs(events)).toEqual([
      { type: 'koboldMischief', president: 1, outcome: { kind: 'nothing' } },
    ]);
  });

  it('カードの効果で移動した先に社長がいても移す', () => {
    // 夜行列車カードで、社長0が S から B へ。移動先は S を除く A・B・C・D・Z から抽選し、値 0.2 は B。
    const { state } = play(
      valueSequence(0.2),
      [{ type: 'useCard', index: 0 }],
      game(['S', 'D', 'B'], { kobold: 0 }, [{ hand: [{ card: 'nightTrain', remainingUses: 1 }] }]),
      board,
    );
    expect(state.presidents[0]!.position).toBe('B');
    expect(state.kobold).toBe(2);
  });
});

describe('妖精おまかせカード', () => {
  const fairyInHand = [{ hand: [{ card: 'fairy', remainingUses: 1 }] }];
  const useFairy = (target?: number) =>
    target === undefined
      ? ({ type: 'useCard', index: 0 } as const)
      : ({ type: 'useCard', index: 0, target } as const);

  it('自分に付いているコボルトを、選んだ社長に移す', () => {
    const { state, events } = play(
      valueSequence(0),
      [useFairy(2)],
      game(['S', 'S', 'S'], { kobold: 0 }, fairyInHand),
      withMischiefs(NOTHING),
    );
    expect(events).toEqual([
      { type: 'cardUsed', president: 0, card: 'fairy', usedUp: true },
      { type: 'koboldMoved', from: 0, to: 2, cause: 'card' },
      { type: 'turnStarted', president: 1 },
    ]);
    expect(state.kobold).toBe(2);
    expect(state.presidents[0]!.hand).toEqual([]);
  });

  it('コボルトが付いていないときは使えない', () => {
    for (const kobold of [null, 1]) {
      const before = game(['S', 'S', 'S'], { kobold }, fairyInHand);
      const { state, events } = play(valueSequence(0), [useFairy(2)], before, board);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'noKobold' }]);
      expect(state).toEqual(before);
    }
  });

  describe('失敗の確率があるとき', () => {
    /** 1/8 の確率で失敗する妖精おまかせカードの盤面。 */
    const risky: Board = {
      ...withMischiefs(NOTHING),
      cards: [card('fairy', { kind: 'passKobold', failChance: 1 / 8 }), BLOW, NIGHT_TRAIN],
    };

    it('乱数が確率を下回ると失敗し、コボルトは移らず、カードはなくなる', () => {
      const { state, events } = play(
        valueSequence(0.1),
        [useFairy(2)],
        game(['S', 'S', 'S'], { kobold: 0 }, fairyInHand),
        risky,
      );
      expect(events.slice(0, 2)).toEqual([
        { type: 'cardUsed', president: 0, card: 'fairy', usedUp: true },
        { type: 'cardFailed', president: 0, card: 'fairy' },
      ]);
      expect(state.kobold).toBe(0);
      expect(state.presidents[0]!.hand).toEqual([]);
    });

    it('乱数が確率以上なら成功して、コボルトを移す', () => {
      const { state, events } = play(
        valueSequence(0.125),
        [useFairy(2)],
        game(['S', 'S', 'S'], { kobold: 0 }, fairyInHand),
        risky,
      );
      expect(events).toContainEqual({ type: 'koboldMoved', from: 0, to: 2, cause: 'card' });
      expect(state.kobold).toBe(2);
    });
  });

  it('移す相手を選ばないと使えない。自分は選べない', () => {
    const before = game(['S', 'S', 'S'], { kobold: 0 }, fairyInHand);
    expect(play(valueSequence(0), [useFairy()], before, board).events).toEqual([
      { type: 'commandRejected', reason: 'targetRequired' },
    ]);
    expect(play(valueSequence(0), [useFairy(0)], before, board).events).toEqual([
      { type: 'commandRejected', reason: 'invalidTarget' },
    ]);
  });
});
