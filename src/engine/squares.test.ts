import { describe, expect, it } from 'vitest';
import type { Board } from '../board/types';
import { squareAmountCandidates, yearMultiplier, type GameState } from './engine';
import { monthly, noMischief } from '../board/testing';
import {
  confirm,
  newGame,
  play,
  REMOTE_STATION,
  roll,
  step,
  twoPresidents,
  valueSequence,
} from './testing';

const MAN = 10_000;

/**
 * プラスマス・マイナスマスのある盤面。
 *
 *   P(プラス) - S(開始駅) - M(マイナス)
 *               S - T(駅)
 *   Z(目的地。どこともつながっていない駅)
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    { id: 'S', kind: 'station', lat: 0, lon: 0, nameKana: 'S', nameEn: 'S', properties: [] },
    { id: 'T', kind: 'station', lat: 0, lon: 0, nameKana: 'T', nameEn: 'T', properties: [] },
    { id: 'P', kind: 'plus', lat: 0, lon: 0 },
    { id: 'M', kind: 'minus', lat: 0, lon: 0 },
    { id: REMOTE_STATION, kind: 'station', lat: 0, lon: 0, nameKana: 'Z', nameEn: 'Z', properties: [] },
  ],
  links: [
    { a: 'S', b: 'P' },
    { a: 'S', b: 'M' },
    { a: 'S', b: 'T' },
  ],
  squareAmounts: {
    // 4月は候補が3つ。7月は夏で大きい。ほかの月は 10万円。
    plus: monthly((m) =>
      m === 4 ? [100 * MAN, 200 * MAN, 300 * MAN] : m === 7 ? [700 * MAN] : [10 * MAN],
    ),
    // 4月は候補が2つ。1月は冬で大きい。5月は補正で10万円未満の端数が出る金額。
    minus: monthly((m) =>
      m === 4 ? [50 * MAN, 150 * MAN] : m === 1 ? [1200 * MAN] : m === 5 ? [30 * MAN] : [10 * MAN],
    ),
    yearlyGrowth: 0.5,
  },
  cards: [],
  kobold: noMischief,
};

/** 1年目の4月から months か月たった状態。 */
const after = (months: number): GameState => ({
  ...newGame(twoPresidents, 0, board),
  elapsedMonths: months,
});

/** 乱数の値 0 は、サイコロでは出目1になる。 */
const ROLL_ONE = 0;

/** 出目1で `to` へ進んで止まる。draw は金額の抽選に使う乱数の値。 */
const stopAt = (to: string, draw: number, from: GameState = after(0)) =>
  play(valueSequence(ROLL_ONE, draw), [roll, step(to), confirm], from, board);

describe('プラスマス', () => {
  it('止まると、その月の候補から抽選した金額だけ所持金が増える', () => {
    const { state, events } = stopAt('P', 0.5);
    expect(state.presidents[0]!.money).toBe(1200 * MAN);
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'plusSquare',
      amount: 200 * MAN,
      money: 1200 * MAN,
    });
  });
});

describe('マイナスマス', () => {
  it('止まると、その月の候補から抽選した金額だけ所持金が減る', () => {
    const { state, events } = stopAt('M', 0.99);
    expect(state.presidents[0]!.money).toBe(850 * MAN);
    expect(events).toContainEqual({
      type: 'moneyChanged',
      president: 0,
      cause: 'minusSquare',
      amount: -150 * MAN,
      money: 850 * MAN,
    });
  });
});

describe('月ごとの金額', () => {
  it('金額は、止まった月の候補から決まる', () => {
    // 1年目の7月(夏)のプラスマスと、1月(冬)のマイナスマス。
    expect(stopAt('P', 0, after(3)).state.presidents[0]!.money).toBe(1700 * MAN);
    expect(stopAt('M', 0, after(9)).state.presidents[0]!.money).toBe(-200 * MAN);
  });

  it('所持金はマイナスになりうる', () => {
    const { state, events } = stopAt('M', 0, after(9));
    expect(state.presidents[0]!.money).toBeLessThan(0);
    expect(events).toContainEqual(expect.objectContaining({ amount: -1200 * MAN, money: -200 * MAN }));
  });
});

describe('年数の補正値', () => {
  it('1年目は、表の金額のまま', () => {
    // 1年目の3月。
    expect(yearMultiplier(board, after(11))).toBe(1);
    expect(stopAt('P', 0, after(11)).state.presidents[0]!.money).toBe(1010 * MAN);
  });

  it('3月が終わるたびに上がり、金額に掛かる', () => {
    // 2年目の4月は 1.5 倍、3年目の7月は 2 倍。
    expect(yearMultiplier(board, after(12))).toBe(1.5);
    expect(stopAt('P', 0, after(12)).state.presidents[0]!.money).toBe(1150 * MAN);
    expect(yearMultiplier(board, after(27))).toBe(2);
    expect(stopAt('P', 0, after(27)).state.presidents[0]!.money).toBe(2400 * MAN);
    // マイナスは 50万円 × 1.5 = 75万円で、80万円になる。
    expect(stopAt('M', 0, after(12)).state.presidents[0]!.money).toBe(920 * MAN);
  });

  it('補正後の金額は、10万円未満を四捨五入する', () => {
    // 2年目の5月のマイナスマス: 30万円 × 1.5 = 45万円 → 50万円。
    const { events } = stopAt('M', 0, after(13));
    expect(events).toContainEqual(expect.objectContaining({ amount: -50 * MAN }));
  });
});

describe('駅に止まったとき', () => {
  it('所持金は変わらず、金額の抽選もしない', () => {
    const { state, events } = stopAt('T', 0.5);
    expect(state.presidents[0]!.money).toBe(1000 * MAN);
    expect(events.some((e) => e.type === 'moneyChanged')).toBe(false);
    // 乱数を使ったのは、サイコロの1回だけ。
    expect(state.rngState).toBe(1);
  });
});

describe('ほかの社長', () => {
  it('止まった社長の所持金だけが変わり、次の社長の番になる', () => {
    const { state, events } = stopAt('P', 0);
    expect(state.presidents.map((p) => p.money)).toEqual([1100 * MAN, 1000 * MAN]);
    expect(events.map((e) => e.type)).toEqual([
      'diceRolled',
      'stepped',
      'moveConfirmed',
      'moneyChanged',
      'turnStarted',
    ]);
  });
});

describe('金額の候補', () => {
  it('その月の候補に年数の補正値を掛け、10万円未満を四捨五入したものになる', () => {
    // 1年目の4月は 1 倍。
    expect(squareAmountCandidates(board, after(0), 'plus')).toEqual([100 * MAN, 200 * MAN, 300 * MAN]);
    expect(squareAmountCandidates(board, after(0), 'minus')).toEqual([50 * MAN, 150 * MAN]);
    // 2年目の4月は 1.5 倍。
    expect(squareAmountCandidates(board, after(12), 'plus')).toEqual([150 * MAN, 300 * MAN, 450 * MAN]);
    // 2年目の5月のマイナスは 30万円×1.5 = 45万円で、50万円になる。
    expect(squareAmountCandidates(board, after(13), 'minus')).toEqual([50 * MAN]);
  });

  it('止まったときに増減する金額は、候補のどれかになる', () => {
    for (const draw of [0, 0.5, 0.99]) {
      const { events } = stopAt('P', draw, after(12));
      const changed = events.find((e) => e.type === 'moneyChanged');
      expect(squareAmountCandidates(board, after(12), 'plus')).toContain(
        changed?.type === 'moneyChanged' ? changed.amount : null,
      );
    }
  });
});

describe('金額の当たり', () => {
  /**
   * 当たりのある盤面。プラスは4〜9月、マイナスは10〜3月に、2年目まで、10%の確率で当たる。
   * 当たると、倍率の候補から1つを抽選して、金額に掛ける。
   */
  const lucky: Board = {
    ...board,
    squareAmounts: {
      ...board.squareAmounts,
      boosts: {
        plus: { months: [4, 5, 6, 7, 8, 9], untilYear: 2, chance: 0.1, factors: [2, 3, 4, 5] },
        minus: { months: [10, 11, 12, 1, 2, 3], untilYear: 2, chance: 0.1, factors: [2, 5, 8, 10] },
      },
    },
  };
  const luckyAfter = (months: number): GameState => ({
    ...newGame(twoPresidents, 0, lucky),
    elapsedMonths: months,
  });
  /** 出目1で `to` に止まる。draws は、金額・当たりの判定・倍率の抽選に順に使う乱数の値。 */
  const stopLucky = (to: string, from: GameState, ...draws: number[]) =>
    play(valueSequence(ROLL_ONE, ...draws), [roll, step(to), confirm], from, lucky);

  it('当たると、抽選した金額に、抽選した倍率が掛かる', () => {
    // 1年目の4月: 200万円の5倍で 1000万円。
    const { state, events } = stopLucky('P', luckyAfter(0), 0.5, 0.05, 0.99);
    expect(events).toContainEqual({
      type: 'squareAmountBoosted',
      president: 0,
      kind: 'plus',
      amount: 200 * MAN,
      factor: 5,
    });
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'moneyChanged', cause: 'plusSquare', amount: 1000 * MAN }),
    );
    expect(state.presidents[0]!.money).toBe(2000 * MAN);
  });

  it('マイナスマスも、決まった月なら当たりで金額が何倍かになる', () => {
    // 1年目の1月: 1200万円の8倍で 9600万円を失う。
    const { state, events } = stopLucky('M', luckyAfter(9), 0, 0, 0.5);
    expect(events).toContainEqual(expect.objectContaining({ type: 'squareAmountBoosted', kind: 'minus', factor: 8 }));
    expect(state.presidents[0]!.money).toBe((1000 - 9600) * MAN);
  });

  it('当たりの判定に外れると、金額はそのまま', () => {
    const { state, events } = stopLucky('P', luckyAfter(0), 0.5, 0.1);
    expect(events.some((e) => e.type === 'squareAmountBoosted')).toBe(false);
    expect(state.presidents[0]!.money).toBe(1200 * MAN);
  });

  it('決まった月の外では、当たらない', () => {
    // 1年目の10月のプラスマスと、7月のマイナスマス。当たりの判定に使うはずの値が 0 でも当たらない。
    for (const [to, months] of [['P', 6], ['M', 3]] as const) {
      const { events } = stopLucky(to, luckyAfter(months), 0, 0, 0);
      expect(events.some((e) => e.type === 'squareAmountBoosted')).toBe(false);
    }
  });

  it('決まった年数を過ぎると、当たらない', () => {
    // 2年目の4月は当たり、3年目の4月は当たらない。
    expect(stopLucky('P', luckyAfter(12), 0, 0, 0).events.some((e) => e.type === 'squareAmountBoosted')).toBe(true);
    expect(stopLucky('P', luckyAfter(24), 0, 0, 0).events.some((e) => e.type === 'squareAmountBoosted')).toBe(false);
  });

  it('当たりのない月には、当たりの判定に乱数を使わない', () => {
    const plain = stopAt('P', 0.5);
    const outOfSeason = stopLucky('P', luckyAfter(6), 0.5);
    expect(outOfSeason.state.rngState).toBe(plain.state.rngState);
  });
});
