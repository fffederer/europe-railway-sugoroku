import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, Property, Square } from '../board/types';
import { HAND_LIMIT, type HeldCard } from './cards';
import { cardShopAt, shopPriceOf, type Command, type GameState } from './engine';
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

const station = (id: string, extra: Partial<Extract<Square, { kind: 'station' }>> = {}): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
  properties: [],
  ...extra,
});

/** 売り場で 200万円の快速きっぷ。 */
const RAPID: CardDefinition = {
  id: 'rapid',
  name: '快速きっぷ',
  description: 'サイコロを2個振る',
  effect: { kind: 'dice', dice: 2 },
  weight: 1,
  price: 200 * MAN,
};
/** 売り場で 500万円の快速定期券。使える回数は 5〜7回。 */
const RAPID_PASS: CardDefinition = {
  id: 'rapidPass',
  name: '快速定期券',
  description: 'サイコロを2個振る',
  effect: { kind: 'dice', dice: 2 },
  uses: { min: 5, max: 7 },
  weight: 1,
  price: 500 * MAN,
};
/** 売り場で 2000万円の特急きっぷ。初期所持金(1000万円)では買えない。 */
const EXPRESS: CardDefinition = {
  id: 'express',
  name: '特急きっぷ',
  description: 'サイコロを3個振る',
  effect: { kind: 'dice', dice: 3 },
  weight: 1,
  price: 2000 * MAN,
};
/** 売り場に置かないカード(価格がない)。 */
const NIGHT_TRAIN: CardDefinition = {
  id: 'nightTrain',
  name: '夜行列車カード',
  description: 'どこかの駅へ移動する',
  effect: { kind: 'warp', target: 'self' },
  weight: 1,
};

/**
 * カード売り場のある盤面。
 *
 *   P(駅。売り場と物件) - S(開始駅) - M(駅。売り場) - N(駅。売り場なし)
 *   Z(目的地。どこともつながっていない駅)
 *
 * M の売り場は快速きっぷ・快速定期券・特急きっぷ、P の売り場は快速きっぷ。P の物件は p1(300万円)。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    station('M', { cardShop: ['rapid', 'rapidPass', 'express'] }),
    station('N'),
    station('P', { cardShop: ['rapid'], properties: [property('p1', 300 * MAN)] }),
    station(REMOTE_STATION),
  ],
  links: [
    { a: 'S', b: 'M' },
    { a: 'M', b: 'N' },
    { a: 'S', b: 'P' },
  ],
  squareAmounts: {
    plus: monthly(() => [10 * MAN]),
    minus: monthly(() => [10 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [RAPID, RAPID_PASS, EXPRESS, NIGHT_TRAIN],
  kobold: noMischief,
};

const held = (card: CardDefinition, remainingUses = 1): HeldCard => ({ card: card.id, remainingUses });

/** 最初の番の社長が hand を手札に持っている、新しいゲーム。 */
const holding = (...hand: HeldCard[]): GameState => {
  const state = newGame(twoPresidents, 0, board);
  return { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, hand } : p)) };
};

const dice = diceSequence(1);
const run = (commands: Command[], from: GameState = holding()) => play(dice, commands, from, board);

/** 番の社長が、出目1で開始駅の隣の駅 `to` に止まる。 */
const stopAt = (to: string): Command[] => [roll, step(to), confirm];
const buyCard = (card: CardDefinition, discard?: number): Command =>
  discard === undefined ? { type: 'buyCard', card: card.id } : { type: 'buyCard', card: card.id, discard };
const finishShopping: Command = { type: 'finishShopping' };

describe('カード売り場', () => {
  it('売り場のある駅に止まると、売り場が開く', () => {
    const { state, events } = run(stopAt('M'));
    expect(state.turn).toEqual({ phase: 'shopping' });
    expect(events.at(-1)).toEqual({ type: 'cardShopOpened', president: 0, station: 'M' });
    // 売り場を出るまで、番は進まない。
    expect(state.currentIndex).toBe(0);
  });

  it('売り場のない駅では、売り場は開かない', () => {
    const afterM = run([...stopAt('M'), finishShopping]);
    // 2人目は開始駅から M へ、1人目は M から N へ進む。
    const { state, events } = run([...stopAt('M'), finishShopping, roll, step('N'), confirm], afterM.state);
    expect(events.filter((e) => e.type === 'cardShopOpened')).toHaveLength(1);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
  });

  it('売り場の品ぞろえは、盤面データで駅ごとに決まる', () => {
    expect(cardShopAt(board, 'M').map((card) => card.id)).toEqual(['rapid', 'rapidPass', 'express']);
    expect(cardShopAt(board, 'P').map((card) => card.id)).toEqual(['rapid']);
    expect(cardShopAt(board, 'N')).toEqual([]);
  });

  it('所持金でカードを買うと、手札の最後に加わり、価格の分だけ所持金が減る', () => {
    const { state, events } = run([...stopAt('M'), buyCard(RAPID)], holding(held(EXPRESS)));
    expect(state.presidents[0]!.hand).toEqual([held(EXPRESS), held(RAPID)]);
    expect(state.presidents[0]!.money).toBe(800 * MAN);
    expect(events.at(-1)).toEqual({
      type: 'cardBought',
      president: 0,
      card: 'rapid',
      price: 200 * MAN,
      money: 800 * MAN,
    });
  });

  it('続けて何枚でも買え、売り場を出ると次の社長の番になる', () => {
    const { state, events } = run([...stopAt('M'), buyCard(RAPID), buyCard(RAPID), finishShopping]);
    expect(state.presidents[0]!.hand).toEqual([held(RAPID), held(RAPID)]);
    expect(state.presidents[0]!.money).toBe(600 * MAN);
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('定期券を買うと、使える回数を抽選する', () => {
    // 出目1(乱数の値は 1/12)なので、5〜7回のうち 5回になる。
    const { state } = run([...stopAt('M'), buyCard(RAPID_PASS)]);
    expect(state.presidents[0]!.hand).toEqual([held(RAPID_PASS, 5)]);
  });

  it('所持金が足りないカードは買えない', () => {
    const before = run(stopAt('M'));
    const { state, events } = run([buyCard(EXPRESS)], before.state);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'cannotAfford' }]);
    expect(state).toBe(before.state);
  });

  it('その売り場に置いていないカードは買えない', () => {
    const atP = run([...stopAt('P'), { type: 'finishBuying' }]);
    expect(run([buyCard(RAPID_PASS)], atP.state).events).toEqual([
      { type: 'commandRejected', reason: 'notSoldAtShop' },
    ]);
    const atM = run(stopAt('M'));
    expect(run([buyCard(NIGHT_TRAIN)], atM.state).events).toEqual([
      { type: 'commandRejected', reason: 'notSoldAtShop' },
    ]);
  });

  it('売り場にいないときは、カードを買えない', () => {
    expect(run([buyCard(RAPID)]).events).toEqual([{ type: 'commandRejected', reason: 'notShopping' }]);
    expect(run([finishShopping]).events).toEqual([{ type: 'commandRejected', reason: 'notShopping' }]);
  });

  it('売り場にいる間は、ほかの行動はできない', () => {
    const before = run(stopAt('M'));
    expect(run([roll], before.state).events).toEqual([{ type: 'commandRejected', reason: 'shopping' }]);
  });

  it('物件のある駅では、物件の購入を終えてから売り場が開く', () => {
    const stopped = run(stopAt('P'));
    expect(stopped.state.turn).toEqual({ phase: 'buying' });
    const { state, events } = run([{ type: 'finishBuying' }], stopped.state);
    expect(state.turn).toEqual({ phase: 'shopping' });
    expect(events).toEqual([{ type: 'cardShopOpened', president: 0, station: 'P' }]);
  });

  describe('手札が8枚のとき', () => {
    const full = (): GameState =>
      run(stopAt('M'), holding(...Array.from({ length: HAND_LIMIT }, () => held(EXPRESS)))).state;

    it('捨てる1枚を選ばないと買えない', () => {
      const before = full();
      const { state, events } = run([buyCard(RAPID)], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'handFull' }]);
      expect(state).toBe(before);
    });

    it('捨てる1枚を選ぶと、そのカードを捨ててから買う', () => {
      const { state, events } = run([buyCard(RAPID, 2)], full());
      const { hand } = state.presidents[0]!;
      expect(hand).toHaveLength(HAND_LIMIT);
      expect(hand.at(-1)).toEqual(held(RAPID));
      expect(events).toEqual([
        { type: 'cardDiscarded', president: 0, card: 'express' },
        { type: 'cardBought', president: 0, card: 'rapid', price: 200 * MAN, money: 800 * MAN },
      ]);
    });

    it('手札にない番号を選んだら買えない', () => {
      expect(run([buyCard(RAPID, HAND_LIMIT)], full()).events).toEqual([
        { type: 'commandRejected', reason: 'noSuchCard' },
      ]);
    });

    it('買えないカードでは、手札を捨てない', () => {
      const before = full();
      const { state, events } = run([buyCard(EXPRESS, 0)], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'cannotAfford' }]);
      expect(state).toBe(before);
    });
  });
});

describe('ダイヤ改正', () => {
  /** year 年目の3月で、最後の社長の番になっているゲーム。 */
  const endOfYear = (year: number): GameState => ({
    ...newGame({ ...twoPresidents, years: 99 }, 0, board),
    elapsedMonths: year * 12 - 1,
    currentIndex: 1,
  });
  /** year 年目の4月の初めのゲーム。 */
  const startOfYear = (year: number): GameState => ({
    ...newGame({ ...twoPresidents, years: 99 }, 0, board),
    elapsedMonths: (year - 1) * 12,
  });

  it('17年目の4月の初めに告知され、売り場の価格が2倍になる', () => {
    const before = endOfYear(16);
    expect(shopPriceOf(before, RAPID)).toBe(200 * MAN);
    // 2人目が M の売り場に止まり、何も買わずに出ると、17年目の4月になる。
    const { state, events } = run([...stopAt('M'), finishShopping], before);
    const revised = events.findIndex((e) => e.type === 'timetableRevised');
    expect(events[revised]).toEqual({ type: 'timetableRevised', year: 17, factor: 2 });
    expect(events[revised - 1]).toEqual({ type: 'monthStarted', year: 17, month: 4 });
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 0 });
    expect(shopPriceOf(state, RAPID)).toBe(400 * MAN);
  });

  it('37年目・57年目・77年目にも起き、価格は1年目の4倍・8倍・16倍になる', () => {
    const factorAt = (year: number) => {
      const { events } = run([...stopAt('M'), finishShopping], endOfYear(year - 1));
      return events.find((e) => e.type === 'timetableRevised');
    };
    expect(factorAt(37)).toEqual({ type: 'timetableRevised', year: 37, factor: 4 });
    expect(factorAt(57)).toEqual({ type: 'timetableRevised', year: 57, factor: 8 });
    expect(factorAt(77)).toEqual({ type: 'timetableRevised', year: 77, factor: 16 });
    expect([1, 16, 17, 36, 37, 56, 57, 76, 77, 99].map((y) => shopPriceOf(startOfYear(y), RAPID) / MAN)).toEqual(
      [200, 200, 400, 400, 800, 800, 1600, 1600, 3200, 3200],
    );
  });

  it('ほかの年や、ほかの月には起きない', () => {
    const quiet = (state: GameState) =>
      run([...stopAt('M'), finishShopping], state).events.every((e) => e.type !== 'timetableRevised');
    expect(quiet(endOfYear(15))).toBe(true);
    expect(quiet(endOfYear(17))).toBe(true);
    // 17年目の4月から5月へ。
    expect(quiet({ ...startOfYear(17), currentIndex: 1 })).toBe(true);
  });

  it('4月の最初の社長が休みで番を飛ばされても、告知される', () => {
    const before = endOfYear(16);
    const resting: GameState = {
      ...before,
      presidents: before.presidents.map((p, i) => (i === 0 ? { ...p, restMonths: 1 } : p)),
    };
    const { events } = run([...stopAt('M'), finishShopping], resting);
    expect(events).toContainEqual({ type: 'timetableRevised', year: 17, factor: 2 });
    expect(events).toContainEqual({ type: 'turnSkipped', president: 0, remaining: 0 });
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
  });

  it('改正のあとは、売り場で2倍の価格を払う', () => {
    const { state, events } = run([...stopAt('M'), buyCard(RAPID)], startOfYear(17));
    expect(state.presidents[0]!.money).toBe(600 * MAN);
    expect(events.at(-1)).toMatchObject({ type: 'cardBought', price: 400 * MAN });
  });
});
