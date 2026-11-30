import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, Property } from '../board/types';
import {
  currentPresident,
  monopolistOf,
  ownerOf,
  propertiesOf,
  standings,
  totalAssets,
  type Command,
  type GameEvent,
  type GameState,
} from './engine';
import { confirm, diceSequence, newGame, play, REMOTE_STATION, roll, step, twoPresidents } from './testing';

const MAN = 10_000;

const property = (id: string, price: number, ratePercent: number): Property => ({
  id,
  name: id,
  industry: 'commerce',
  price,
  ratePercent,
  description: '',
});

/**
 * 物件のある盤面。
 *
 *   U(駅) - S(開始駅。物件なし) - T(駅)
 *   Z(目的地。どこともつながっていない駅)
 *
 * T の物件は t1(1000万円・10%)と t2(500万円・20%)、U の物件は u1(300万円・50%)。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    { id: 'S', kind: 'station', lat: 0, lon: 0, nameKana: 'S', nameEn: 'S', properties: [] },
    {
      id: 'T',
      kind: 'station',
      lat: 0,
      lon: 0,
      nameKana: 'T',
      nameEn: 'T',
      properties: [property('t1', 1000 * MAN, 10), property('t2', 500 * MAN, 20)],
    },
    {
      id: 'U',
      kind: 'station',
      lat: 0,
      lon: 0,
      nameKana: 'U',
      nameEn: 'U',
      properties: [property('u1', 300 * MAN, 50)],
    },
    { id: REMOTE_STATION, kind: 'station', lat: 0, lon: 0, nameKana: 'Z', nameEn: 'Z', properties: [] },
  ],
  links: [
    { a: 'S', b: 'T' },
    { a: 'S', b: 'U' },
  ],
  squareAmounts: {
    plus: monthly(() => [10 * MAN]),
    minus: monthly(() => [10 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [],
  kobold: noMischief,
};

const dice = diceSequence(1);
const start = (): GameState => newGame(twoPresidents, 0, board);
const run = (commands: Command[], from: GameState = start()) => play(dice, commands, from, board);

/** 番の社長が、出目1で開始駅の隣の駅 `to` に止まる。 */
const stopAt = (to: string): Command[] => [roll, step(to), confirm];
/** 物件をまとめて買う。1件だけのときも同じコマンド。 */
const buy = (...propertyIds: string[]): Command => ({ type: 'buyProperties', properties: propertyIds });
const finish: Command = { type: 'finishBuying' };

describe('駅に止まったとき', () => {
  it('物件のある駅では、その駅の物件を買える段階になる', () => {
    const { state, events } = run(stopAt('T'));
    expect(events).toContainEqual({ type: 'propertiesOffered', president: 0, station: 'T' });
    expect(state.turn).toEqual({ phase: 'buying' });
    // 購入を終えるまで、番は移らない。
    expect(state.currentIndex).toBe(0);
  });

  it('購入を終えると、次の社長の番になる', () => {
    const { state, events } = run([...stopAt('T'), finish]);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(currentPresident(state)).toBe(state.presidents[1]);
    expect(events).toContainEqual({ type: 'turnStarted', president: 1 });
  });

  it('物件のない駅では、そのまま次の社長の番になる', () => {
    const afterFirst = run([...stopAt('T'), finish]).state;
    // 2人目は T へ行って戻れないので、1人目が T から S へ戻る番まで進める。
    const { state } = run([...stopAt('U'), finish, roll, step('S'), confirm], afterFirst);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
    expect(state.currentIndex).toBe(1);
  });

  it('購入の段階でないときは、購入も購入の終了もできない', () => {
    for (const command of [buy('t1'), finish]) {
      const { state, events } = run([command]);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notBuying' }]);
      expect(state).toEqual(start());
    }
  });

  it('購入の段階では、サイコロを振ることも動くこともできない', () => {
    const offered = run(stopAt('T')).state;
    for (const command of [roll, step('S'), confirm]) {
      const { state, events } = run([command], offered);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'buying' }]);
      expect(state).toEqual(offered);
    }
  });
});

describe('目的地の駅での購入', () => {
  /** 目的地が T のゲーム。 */
  const heading = (): GameState => ({ ...start(), destination: 'T' });

  it('止まった時点で到着になり、援助金を受け取ってから物件を買う段階になる', () => {
    const { state, events } = run(stopAt('T'), heading());
    expect(events.slice(-4).map((e) => e.type)).toEqual([
      'destinationReached',
      'moneyChanged',
      'koboldMoved',
      'propertiesOffered',
    ]);
    expect(state.presidents[0]!.money).toBe(15620 * MAN);
    expect(state.turn).toEqual({ phase: 'buying' });
  });

  it('受け取った援助金で、その駅の物件を買える', () => {
    // 初期所持金の 1000万円では t1(1000万円)と t2(500万円)の両方は買えない。
    const { state } = run([...stopAt('T'), buy('t1'), buy('t2')], heading());
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t1', 't2']);
    expect(state.presidents[0]!.money).toBe(14120 * MAN);
  });

  it('次の目的地は、購入を終えたときに抽選される', () => {
    const offered = run(stopAt('T'), heading());
    expect(offered.events.some((e) => e.type === 'destinationChosen')).toBe(false);
    expect(offered.state.destination).toBe('T');

    const finished = run([finish], offered.state);
    expect(finished.events.map((e) => e.type)).toEqual(['destinationChosen', 'turnStarted']);
    expect(finished.state.destination).not.toBe('T');
    // 援助金を受け取るのは1回だけ。
    expect(finished.state.presidents[0]!.money).toBe(15620 * MAN);
  });

  it('目的地でない駅では、購入を終えても目的地は変わらない', () => {
    const { state, events } = run([...stopAt('U'), finish], heading());
    expect(events.some((e) => e.type === 'destinationChosen')).toBe(false);
    expect(state.destination).toBe('T');
  });
});

/** 社長の所持金を、行動順に amounts にしたゲーム。 */
const withMoney = (state: GameState, ...amounts: number[]): GameState => ({
  ...state,
  presidents: state.presidents.map((p, i) => ({ ...p, money: amounts[i] ?? p.money })),
});

describe('物件の購入', () => {
  it('持ち主のいない物件を買うと、価格の分だけ所持金が減り、所有者になる', () => {
    const { state, events } = run([...stopAt('T'), buy('t2')]);
    expect(events).toContainEqual({
      type: 'propertyBought',
      president: 0,
      property: 't2',
      price: 500 * MAN,
      money: 500 * MAN,
    });
    expect(state.presidents[0]!.money).toBe(500 * MAN);
    expect(ownerOf(state, 't2')).toBe(0);
    expect(ownerOf(state, 't1')).toBeNull();
  });

  it('所持金の範囲で、何件でも買える', () => {
    const rich = withMoney(start(), 2000 * MAN);
    const { state } = run([...stopAt('T'), buy('t1'), buy('t2')], rich);
    expect(state.presidents[0]!.money).toBe(500 * MAN);
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t1', 't2']);
    // 買ったあとも、購入を終えるまでは購入の段階が続く。
    expect(state.turn).toEqual({ phase: 'buying' });
  });

  it('所持金とちょうど同じ価格の物件は買える', () => {
    const { state } = run([...stopAt('T'), buy('t1')]);
    expect(state.presidents[0]!.money).toBe(0);
    expect(ownerOf(state, 't1')).toBe(0);
  });

  it('所持金で足りない物件は買えない', () => {
    const bought = run([...stopAt('T'), buy('t1')]).state;
    const { state, events } = run([buy('t2')], bought);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'cannotAfford' }]);
    expect(state).toEqual(bought);
  });

  it('他の社長が所有している物件は買えない', () => {
    // 1人目が T で t2 を買い、2人目が同じ T に止まる。
    const { state, events } = run([...stopAt('T'), buy('t2'), finish, ...stopAt('T'), buy('t2')]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'alreadyOwned' });
    expect(ownerOf(state, 't2')).toBe(0);
    expect(state.presidents[1]!.money).toBe(1000 * MAN);
  });

  it('自分がすでに所有している物件は、もう一度買えない', () => {
    const { state, events } = run([...stopAt('T'), buy('t2'), buy('t2')]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'alreadyOwned' });
    expect(state.presidents[0]!.money).toBe(500 * MAN);
  });

  it('止まった駅のものでない物件は買えない', () => {
    const { state, events } = run([...stopAt('T'), buy('u1')]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'notSoldHere' });
    expect(ownerOf(state, 'u1')).toBeNull();
  });
});

describe('まとめて購入', () => {
  const rich = (): GameState => withMoney(start(), 2000 * MAN);

  it('複数の物件を1回でまとめて買える', () => {
    const { state, events } = run([...stopAt('T'), buy('t1', 't2')], rich());
    expect(propertiesOf(board, state, 0).map((p) => p.id)).toEqual(['t1', 't2']);
    expect(state.presidents[0]!.money).toBe(500 * MAN);
    // 物件ごとに、買った出来事が渡した順に返る。money は、その物件を買ったあとの所持金。
    expect(events.slice(-3)).toEqual([
      { type: 'propertyBought', president: 0, property: 't1', price: 1000 * MAN, money: 1000 * MAN },
      { type: 'propertyBought', president: 0, property: 't2', price: 500 * MAN, money: 500 * MAN },
      { type: 'monopolyAchieved', president: 0, station: 'T' },
    ]);
  });

  it('合計が所持金を超えるときは、1件も買えない', () => {
    // 初期所持金は 1000万円。t1(1000万円)だけなら買えるが、t2(500万円)と合わせると足りない。
    const offered = run(stopAt('T')).state;
    const { state, events } = run([buy('t1', 't2')], offered);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'cannotAfford' }]);
    expect(state).toEqual(offered);
  });

  it('買えない物件が1つでも混ざっていると、1件も買えない', () => {
    const offered = run(stopAt('T'), rich()).state;
    const cases: [string[], string][] = [
      [['t1', 'u1'], 'notSoldHere'],
      [['t1', 't1'], 'alreadyOwned'],
    ];
    for (const [ids, reason] of cases) {
      const { state, events } = run([buy(...ids)], offered);
      expect(events).toEqual([{ type: 'commandRejected', reason }]);
      expect(state).toEqual(offered);
    }
  });

  it('物件を1つも選ばずに買うことはできない', () => {
    const offered = run(stopAt('T')).state;
    const { state, events } = run([buy()], offered);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'nothingSelected' }]);
    expect(state).toEqual(offered);
  });
});

describe('独占', () => {
  it('1つの駅の物件をすべて所有すると、独占になる', () => {
    const rich = withMoney(start(), 2000 * MAN);
    const first = run([...stopAt('T'), buy('t1')], rich);
    expect(monopolistOf(board, first.state, 'T')).toBeNull();
    expect(first.events.some((e) => e.type === 'monopolyAchieved')).toBe(false);

    const second = run([buy('t2')], first.state);
    expect(monopolistOf(board, second.state, 'T')).toBe(0);
    expect(second.events).toEqual([
      { type: 'propertyBought', president: 0, property: 't2', price: 500 * MAN, money: 500 * MAN },
      { type: 'monopolyAchieved', president: 0, station: 'T' },
    ]);
  });

  it('別々の社長が所有している駅は、独占にならない', () => {
    const owned: GameState = { ...start(), owners: { t1: 0, t2: 1 } };
    expect(monopolistOf(board, owned, 'T')).toBeNull();
  });

  it('物件のない駅や、駅でないマスは、独占にならない', () => {
    expect(monopolistOf(board, start(), 'S')).toBeNull();
    expect(monopolistOf(board, start(), 'nowhere')).toBeNull();
  });
});

describe('総資産と順位', () => {
  it('総資産は、所持金と所有物件の定価の合計', () => {
    const { state } = run([...stopAt('T'), buy('t2')]);
    // 500万円を払って 500万円の物件を持つので、総資産は変わらない。
    expect(totalAssets(board, state, 0)).toBe(1000 * MAN);
    expect(totalAssets(board, { ...state, owners: { t1: 1, t2: 0, u1: 1 } }, 1)).toBe(2300 * MAN);
  });

  it('借金は、総資産にマイナスとして数える', () => {
    const inDebt: GameState = { ...withMoney(start(), -800 * MAN), owners: { t2: 0 } };
    expect(totalAssets(board, inDebt, 0)).toBe(-300 * MAN);
  });

  it('順位は総資産の多い順に付く', () => {
    const state: GameState = { ...withMoney(start(), 100 * MAN, 900 * MAN), owners: { t1: 0 } };
    expect(standings(board, state)).toEqual([
      { president: 0, money: 100 * MAN, totalAssets: 1100 * MAN, rank: 1 },
      { president: 1, money: 900 * MAN, totalAssets: 900 * MAN, rank: 2 },
    ]);
  });

  it('総資産が同じ社長は同じ順位になり、次の社長の順位はその人数分だけ下がる', () => {
    const three = newGame(
      { ...twoPresidents, presidents: [...twoPresidents.presidents, { name: 'みどり', color: 'green' }] },
      0,
      board,
    );
    const state = withMoney(three, 500 * MAN, 900 * MAN, 900 * MAN);
    expect(standings(board, state).map((s) => s.rank)).toEqual([3, 1, 1]);
  });
});

/** 1年目の4月から months か月たったゲーム。11 なら1年目の3月。 */
const after = (months: number, state: GameState = start()): GameState => ({
  ...state,
  elapsedMonths: months,
});
/** 全社長が1回ずつ行動して、月を終える(物件は買わない)。 */
const finishMonth: Command[] = [...stopAt('T'), finish, ...stopAt('T'), finish];
const settlements = (events: GameEvent[]) => events.filter((e) => e.type === 'settlementHeld');

describe('決算', () => {
  it('3月の終わりに、価格×収益率の収益が所持金に加わる', () => {
    // 1人目は t1(1000万円・10%)、2人目は t2(500万円・20%)を所有している。
    const { state, events } = run(finishMonth, after(11, { ...start(), owners: { t1: 0, t2: 1 } }));
    expect(state.presidents.map((p) => p.money)).toEqual([1100 * MAN, 1100 * MAN]);
    expect(settlements(events)).toEqual([
      {
        type: 'settlementHeld',
        year: 1,
        results: [
          { president: 0, income: 100 * MAN, money: 1100 * MAN, totalAssets: 2100 * MAN, rank: 1 },
          { president: 1, income: 100 * MAN, money: 1100 * MAN, totalAssets: 1600 * MAN, rank: 2 },
        ],
      },
    ]);
  });

  it('独占している駅の収益は2倍になる', () => {
    // 1人目は T を独占している: (1000万円×10% + 500万円×20%)×2 = 400万円。
    // 2人目の U は物件が u1 だけなので、これも独占になる: 300万円×50%×2 = 300万円。
    const { state } = run(finishMonth, after(11, { ...start(), owners: { t1: 0, t2: 0, u1: 1 } }));
    expect(state.presidents.map((p) => p.money)).toEqual([1400 * MAN, 1300 * MAN]);
  });

  it('物件を持たない社長の収益は 0', () => {
    const { state, events } = run(finishMonth, after(11));
    expect(state.presidents.map((p) => p.money)).toEqual([1000 * MAN, 1000 * MAN]);
    expect(settlements(events)).toHaveLength(1);
  });

  it('3月に買った物件も、その決算の収益に入る', () => {
    const { state } = run([...stopAt('T'), buy('t2'), finish, ...stopAt('T'), finish], after(11));
    // 500万円を払い、500万円×20% = 100万円を受け取る。
    expect(state.presidents[0]!.money).toBe(600 * MAN);
  });

  it('3月でない月の終わりには、決算は行われない', () => {
    for (const months of [0, 10, 12]) {
      const { state, events } = run(finishMonth, after(months, { ...start(), owners: { t1: 0 } }));
      expect(settlements(events)).toEqual([]);
      expect(state.presidents[0]!.money).toBe(1000 * MAN);
    }
  });

  it('決算は3月の全社長の行動が終わったあと、新しい年が始まる前に行われる', () => {
    const { events } = run(finishMonth, after(11));
    expect(events.slice(-3).map((e) => e.type)).toEqual([
      'settlementHeld',
      'monthStarted',
      'turnStarted',
    ]);
    // 1人目の番が終わった時点では、まだ行われない。
    expect(settlements(run([...stopAt('T'), finish], after(11)).events)).toEqual([]);
  });

  it('毎年行われる', () => {
    const { events } = run(finishMonth, after(23, { ...start(), owners: { t1: 0 } }));
    expect(settlements(events)).toMatchObject([{ year: 2 }]);
  });

  describe('収益率が0%やマイナスの物件', () => {
    /** U の物件を、u1(300万円・50%)・u2(1000万円・−20%)・u3(500万円・0%)にした盤面。 */
    const withNonPositiveRates: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'U' && s.kind === 'station'
          ? { ...s, properties: [property('u1', 300 * MAN, 50), property('u2', 1000 * MAN, -20), property('u3', 500 * MAN, 0)] }
          : s,
      ),
    };
    const settle = (owners: Record<string, number>) =>
      play(dice, finishMonth, after(11, { ...newGame(twoPresidents, 0, withNonPositiveRates), owners }), withNonPositiveRates);

    it('マイナスの物件の分だけ、持ち主の所持金が減る(0%の物件は何も変えない)', () => {
      // 1人目: 1000万円×−20% = −200万円。2人目: 500万円×0% = 0円。
      const { state, events } = settle({ u2: 0, u3: 1 });
      expect(state.presidents.map((p) => p.money)).toEqual([800 * MAN, 1000 * MAN]);
      expect(settlements(events)).toMatchObject([{ results: [{ president: 0, income: -200 * MAN }, { president: 1, income: 0 }] }]);
    });

    it('独占の2倍は、プラスの収益にだけかける', () => {
      // 300万円×50%×2 = 300万円、1000万円×−20% = −200万円(2倍にしない)、0%は0円。
      const { state } = settle({ u1: 0, u2: 0, u3: 0 });
      expect(state.presidents[0]!.money).toBe(1100 * MAN);
    });

    it('収益が足りなければ、決算のあとの所持金はマイナス(借金)になる', () => {
      const from = withMoney(after(11, { ...newGame(twoPresidents, 0, withNonPositiveRates), owners: { u2: 0 } }), 100 * MAN);
      const { state } = play(dice, finishMonth, from, withNonPositiveRates);
      expect(state.presidents[0]!.money).toBe(-100 * MAN);
    });
  });

  it('収益は10万円未満を四捨五入する', () => {
    // 250万円×6% = 15万円で、20万円になる。
    const odd: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'U' && s.kind === 'station'
          ? { ...s, properties: [property('u1', 250 * MAN, 6), property('u2', 100 * MAN, 0)] }
          : s,
      ),
    };
    const from = after(11, { ...newGame(twoPresidents, 0, odd), owners: { u1: 0 } });
    const { state } = play(dice, finishMonth, from, odd);
    expect(state.presidents[0]!.money).toBe(1020 * MAN);
  });
});

describe('最終年の決算', () => {
  /** 1年で終わるゲームの、最後の3月。 */
  const lastMonth = (owners: Record<string, number>): GameState =>
    after(11, { ...start(), years: 1, owners });

  it('最終年の3月も決算が行われ、そのあとでゲームが終わる', () => {
    const { state, events } = run(finishMonth, lastMonth({ t1: 0 }));
    expect(events.slice(-2).map((e) => e.type)).toEqual(['settlementHeld', 'gameEnded']);
    expect(state.turn).toEqual({ phase: 'gameOver' });
    expect(state.presidents[0]!.money).toBe(1100 * MAN);
  });

  it('最終順位は、最後の決算の収益を加えた総資産で決まる', () => {
    // 所持金は2人目が多いが、1人目は T を独占していて、決算の収益で逆転する。
    const from = withMoney(lastMonth({ t1: 0, t2: 0 }), 0, 1700 * MAN);
    const before = standings(board, from);
    expect(before.map((s) => s.rank)).toEqual([2, 1]);
    const { state } = run(finishMonth, from);
    expect(standings(board, state)).toEqual([
      { president: 0, money: 400 * MAN, totalAssets: 1900 * MAN, rank: 1 },
      { president: 1, money: 1700 * MAN, totalAssets: 1700 * MAN, rank: 2 },
    ]);
  });
});
