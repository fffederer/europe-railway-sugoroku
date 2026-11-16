import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, Property } from '../board/types';
import {
  monopolistOf,
  ownerOf,
  propertiesOf,
  type Command,
  type GameState,
} from './engine';
import { confirm, diceSequence, newGame, play, REMOTE_STATION, roll, step, twoPresidents } from './testing';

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

/**
 * マイナスマスと物件のある盤面。
 *
 *   M(マイナス。いつも 600万円) - S(開始駅。物件なし) - T(駅)
 *                                 S - U(駅)
 *   Z(目的地。どこともつながっていない駅)
 *
 * T の物件は t1(1000万円)と t2(500万円)、U の物件は u1(300万円)。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    { id: 'S', kind: 'station', lat: 0, lon: 0, nameKana: 'S', nameEn: 'S', properties: [] },
    { id: 'M', kind: 'minus', lat: 0, lon: 0 },
    {
      id: 'T',
      kind: 'station',
      lat: 0,
      lon: 0,
      nameKana: 'T',
      nameEn: 'T',
      properties: [property('t1', 1000 * MAN), property('t2', 500 * MAN)],
    },
    {
      id: 'U',
      kind: 'station',
      lat: 0,
      lon: 0,
      nameKana: 'U',
      nameEn: 'U',
      properties: [property('u1', 300 * MAN)],
    },
    { id: REMOTE_STATION, kind: 'station', lat: 0, lon: 0, nameKana: 'Z', nameEn: 'Z', properties: [] },
  ],
  links: [
    { a: 'S', b: 'M' },
    { a: 'S', b: 'T' },
    { a: 'S', b: 'U' },
  ],
  squareAmounts: {
    plus: monthly(() => [10 * MAN]),
    minus: monthly(() => [600 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [],
  kobold: noMischief,
};

const dice = diceSequence(1);
const run = (commands: Command[], from: GameState) => play(dice, commands, from, board);

/** 1人目の所持金が money で、物件の所有者が owners のゲーム。 */
const game = (money: number, owners: Record<string, number>): GameState => {
  const state = newGame(twoPresidents, 0, board);
  return {
    ...state,
    presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, money } : p)),
    owners,
  };
};

/** 番の社長が、出目1でマイナスマスに止まる(600万円を失う)。 */
const hitMinus: Command[] = [roll, step('M'), confirm];
const sell = (...ids: string[]): Command => ({ type: 'sellProperties', properties: ids });

describe('所持金がマイナスになったとき', () => {
  it('物件を所有していれば、売る物件を選ぶ段階になる', () => {
    const { state, events } = run(hitMinus, game(100 * MAN, { t1: 0, t2: 0 }));
    expect(state.presidents[0]!.money).toBe(-500 * MAN);
    expect(state.turn).toEqual({ phase: 'selling' });
    expect(events.at(-1)).toEqual({ type: 'saleRequired', president: 0, money: -500 * MAN });
    // 売却が済むまで、番は移らない。
    expect(state.currentIndex).toBe(0);
  });

  it('所持金がちょうど 0 なら、売却にならない', () => {
    const { state, events } = run(hitMinus, game(600 * MAN, { t1: 0 }));
    expect(state.presidents[0]!.money).toBe(0);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(state.currentIndex).toBe(1);
    expect(events.some((e) => e.type === 'saleRequired' || e.type === 'debtCarried')).toBe(false);
  });

  it('他の社長の物件は、売る対象にならない', () => {
    // 物件を持っているのは2人目だけ。
    const { state } = run(hitMinus, game(100 * MAN, { t1: 1 }));
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(ownerOf(state, 't1')).toBe(1);
  });
});

describe('物件の売却', () => {
  /** 1人目が 500万円の借金で、T を独占し、u1 も所有している。 */
  const selling = (): GameState =>
    run(hitMinus, game(100 * MAN, { t1: 0, t2: 0, u1: 0 })).state;

  it('定価の半額で売れて、売った物件は持ち主なしに戻る', () => {
    const { state, events } = run([sell('t2')], selling());
    expect(events[0]).toEqual({
      type: 'propertySold',
      president: 0,
      property: 't2',
      price: 250 * MAN,
      money: -250 * MAN,
    });
    expect(state.presidents[0]!.money).toBe(-250 * MAN);
    expect(ownerOf(state, 't2')).toBeNull();
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t1', 'u1']);
  });

  it('所持金がまだマイナスなら、売却が続く', () => {
    const { state } = run([sell('t2')], selling());
    expect(state.turn).toEqual({ phase: 'selling' });
    expect(state.currentIndex).toBe(0);
  });

  it('所持金が 0 以上になると売却が終わり、次の社長の番になる', () => {
    // t2 で 250万円、u1 で 150万円、t1 で 500万円。
    const { state, events } = run([sell('t2'), sell('u1'), sell('t1')], selling());
    expect(state.presidents[0]!.money).toBe(400 * MAN);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(state.currentIndex).toBe(1);
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
    expect(events.some((e) => e.type === 'debtCarried')).toBe(false);
  });

  it('ちょうど 0 になったときも、売却が終わる', () => {
    const { state } = run([sell('t1')], selling());
    expect(state.presidents[0]!.money).toBe(0);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    // 残りの物件は、売らずに済む。
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t2', 'u1']);
  });

  it('物件を売ると、独占が解ける', () => {
    const before = selling();
    expect(monopolistOf(board, before, 'T')).toBe(0);
    const { state, events } = run([sell('t2')], before);
    expect(monopolistOf(board, state, 'T')).toBeNull();
    expect(events).toContainEqual({ type: 'monopolyLost', president: 0, station: 'T' });
  });

  it('独占していなかった駅の物件を売っても、独占が解けた出来事は返らない', () => {
    const from = run(hitMinus, game(100 * MAN, { t1: 0, t2: 1, u1: 0 })).state;
    const { events } = run([sell('t1')], from);
    expect(events.some((e) => e.type === 'monopolyLost')).toBe(false);
  });

  it('10万円未満の端数が出る半額は、10万円未満を四捨五入する', () => {
    const odd: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'U' && s.kind === 'station' ? { ...s, properties: [property('u1', 310 * MAN)] } : s,
      ),
    };
    const from = play(dice, hitMinus, game(100 * MAN, { u1: 0 }), odd).state;
    const { events } = play(dice, [sell('u1')], from, odd);
    expect(events[0]).toMatchObject({ type: 'propertySold', price: 160 * MAN });
  });
});

describe('物件をまとめて売る', () => {
  /** 1人目が 500万円の借金で、T を独占し、u1 も所有している。売値は t1 が 500万円、t2 が 250万円、u1 が 150万円。 */
  const selling = (): GameState =>
    run(hitMinus, game(100 * MAN, { t1: 0, t2: 0, u1: 0 })).state;

  it('選んだ物件を、渡した順にまとめて売れる', () => {
    const { state, events } = run([sell('u1', 't2', 't1')], selling());
    expect(events.filter((e) => e.type === 'propertySold')).toEqual([
      { type: 'propertySold', president: 0, property: 'u1', price: 150 * MAN, money: -350 * MAN },
      { type: 'propertySold', president: 0, property: 't2', price: 250 * MAN, money: -100 * MAN },
      { type: 'propertySold', president: 0, property: 't1', price: 500 * MAN, money: 400 * MAN },
    ]);
    expect(state.presidents[0]!.money).toBe(400 * MAN);
    expect(propertiesOf(board, state, 0)).toEqual([]);
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('まとめて売っても所持金がまだマイナスなら、売却が続く', () => {
    const { state } = run([sell('u1', 't2')], selling());
    expect(state.presidents[0]!.money).toBe(-100 * MAN);
    expect(state.turn).toEqual({ phase: 'selling' });
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t1']);
  });

  it('独占が解けた出来事は、解けたときの1回だけ返る', () => {
    const { events } = run([sell('t2', 't1')], selling());
    expect(events.filter((e) => e.type === 'monopolyLost')).toEqual([
      { type: 'monopolyLost', president: 0, station: 'T' },
    ]);
  });

  it('1件でも所有していない物件があれば、どれも売らない', () => {
    const from = selling();
    for (const ids of [['u1', 'nothing'], ['u1', 'u1']]) {
      const { state, events } = run([sell(...ids)], from);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notOwned' }]);
      expect(state).toEqual(from);
    }
  });

  it('所持金が 0 以上に戻ったあとの分まで選んでいると、どれも売らない', () => {
    // t1 だけで 0円に戻るので、t2 は売る必要がない。
    const from = selling();
    const { state, events } = run([sell('t1', 't2')], from);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'tooManySelected' }]);
    expect(state).toEqual(from);
  });

  it('1件も選ばなければ、売れない', () => {
    const from = selling();
    const { state, events } = run([sell()], from);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'nothingSelected' }]);
    expect(state).toEqual(from);
  });
});

describe('売れない物件・売れないとき', () => {
  const selling = (): GameState => run(hitMinus, game(100 * MAN, { t1: 0, t2: 1 })).state;

  it('自分が所有していない物件は売れない', () => {
    const from = selling();
    for (const id of ['t2', 'u1', 'nothing']) {
      const { state, events } = run([sell(id)], from);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notOwned' }]);
      expect(state).toEqual(from);
    }
  });

  it('売却の段階でなければ、物件は売れない', () => {
    const from = game(1000 * MAN, { t1: 0 });
    const { state, events } = run([sell('t1')], from);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notSelling' }]);
    expect(state).toEqual(from);
  });

  it('売却の段階では、ほかの操作はできない', () => {
    const from = selling();
    const others: Command[] = [
      roll,
      step('S'),
      confirm,
      { type: 'buyProperties', properties: ['u1'] },
      { type: 'finishBuying' },
    ];
    for (const command of others) {
      const { state, events } = run([command], from);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'selling' }]);
      expect(state).toEqual(from);
    }
  });
});

describe('借金の持ち越し', () => {
  it('売る物件がなければ、借金のまま次の社長の番になる', () => {
    const { state, events } = run(hitMinus, game(100 * MAN, {}));
    expect(state.presidents[0]!.money).toBe(-500 * MAN);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(state.currentIndex).toBe(1);
    expect(events.slice(-2)).toEqual([
      { type: 'debtCarried', president: 0, money: -500 * MAN },
      { type: 'turnStarted', president: 1 },
    ]);
  });

  it('物件をすべて売っても足りなければ、借金を持ち越して続ける', () => {
    // 借金は 500万円。u1 は 150万円にしかならない。
    const from = run(hitMinus, game(100 * MAN, { u1: 0 })).state;
    const { state, events } = run([sell('u1')], from);
    expect(state.presidents[0]!.money).toBe(-350 * MAN);
    expect(propertiesOf(board, state, 0)).toEqual([]);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(events.map((e) => e.type)).toEqual([
      'propertySold',
      'monopolyLost',
      'debtCarried',
      'turnStarted',
    ]);
  });

  it('借金のある社長も、次の番で行動できる', () => {
    const carried = run(hitMinus, game(100 * MAN, {})).state;
    // 2人目が T に止まって番を終え、1人目がマイナスマスから開始駅へ戻る。
    const { state, events } = run(
      [roll, step('T'), confirm, { type: 'finishBuying' }, roll, step('S'), confirm],
      carried,
    );
    expect(state.presidents[0]!.position).toBe('S');
    expect(events.some((e) => e.type === 'commandRejected')).toBe(false);
    expect(events.some((e) => e.type === 'gameEnded')).toBe(false);
  });

  it('借金を持ち越す出来事は、借金になった番にだけ返る', () => {
    const carried = run(hitMinus, game(100 * MAN, {})).state;
    // 2人目の番のあと、借金のままの1人目が開始駅へ戻り、次の番でまたマイナスマスに止まる。
    const secondTurn: Command[] = [roll, step('T'), confirm, { type: 'finishBuying' }];
    const back = run([...secondTurn, roll, step('S'), confirm], carried);
    expect(back.state.presidents[0]!.money).toBe(-500 * MAN);
    expect(back.events.some((e) => e.type === 'debtCarried')).toBe(false);

    const again = run([roll, step('S'), confirm, ...hitMinus], back.state);
    expect(again.state.presidents[0]!.money).toBe(-1100 * MAN);
    expect(again.events.some((e) => e.type === 'debtCarried')).toBe(false);
  });

  it('借金があると、物件は買えない', () => {
    const carried = run(hitMinus, game(100 * MAN, {})).state;
    // 2人目が T と S を往復する間に、1人目はマイナスマスから S、S から T へ進む。
    const round = run(
      [
        roll,
        step('T'),
        confirm,
        { type: 'finishBuying' },
        roll,
        step('S'),
        confirm,
        roll,
        step('S'),
        confirm,
        roll,
        step('T'),
        confirm,
        { type: 'buyProperties', properties: ['t2'] },
      ],
      carried,
    );
    expect(round.events.at(-1)).toEqual({ type: 'commandRejected', reason: 'cannotAfford' });
  });
});
