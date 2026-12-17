import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, Property, Square } from '../board/types';
import { HAND_LIMIT, type HeldCard } from './cards';
import {
  cardSalePriceOf,
  hasCardShop,
  shopCards,
  drawShopLineups,
  shopLineup,
  shopPriceOf,
  SHOP_LINEUP_SIZE,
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
/** 売り場に置かないカード(価格がない)。 */
const NIGHT_TRAIN: CardDefinition = {
  id: 'nightTrain',
  name: '夜行列車カード',
  description: 'どこかの駅へ移動する',
  effect: { kind: 'warp', target: 'self' },
  weight: 1,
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
/** 売り場で 100万円の1マスきっぷ。 */
const STEP: CardDefinition = {
  id: 'step',
  name: '1マスきっぷ',
  description: '1マス進む',
  effect: { kind: 'steps', steps: 1 },
  weight: 1,
  price: 100 * MAN,
};
/** 売り場で 300万円のふっとばしカード。 */
const BLOW: CardDefinition = {
  id: 'blow',
  name: 'ふっとばしカード',
  description: '選んだ社長をどこかの駅へ移動させる',
  effect: { kind: 'warp', target: 'one' },
  weight: 1,
  price: 300 * MAN,
};

/**
 * カード売り場のある盤面。
 *
 *   P(駅。売り場と物件) - S(開始駅) - M(駅。売り場) - N(駅。売り場なし)
 *   Z(目的地。どこともつながっていない駅)
 *
 * 売り場に置けるカードは、快速きっぷ・快速定期券・特急きっぷ・1マスきっぷ・ふっとばしの5種(盤面の並びの順)。
 * 夜行列車カードは価格がないので置けない。P の物件は p1(300万円)。
 * 品ぞろえの抽選は、残っている候補から乱数の値で1つずつ選ぶ。出目1(乱数の値 1/12)なら、いつも候補の先頭を選ぶので、
 * 品ぞろえは快速きっぷ・快速定期券・特急きっぷ・1マスきっぷになる。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    station('M', { cardShop: true }),
    station('N'),
    station('P', { cardShop: true, properties: [property('p1', 300 * MAN)] }),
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
  cards: [RAPID, NIGHT_TRAIN, RAPID_PASS, EXPRESS, STEP, BLOW],
  kobold: noMischief,
};

/** 出目1のときの品ぞろえ。 */
const FIRST_LINEUP = ['rapid', 'rapidPass', 'express', 'step'];

const held = (card: CardDefinition, remainingUses = 1): HeldCard => ({ card: card.id, remainingUses });

/** 最初の番の社長が hand を手札に持っている、新しいゲーム。 */
const holding = (...hand: HeldCard[]): GameState => {
  const state = { ...newGame(twoPresidents, 0, board), shopLineups: { M: FIRST_LINEUP, P: FIRST_LINEUP } };
  return { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, hand } : p)) };
};

const dice = diceSequence(1);
const run = (commands: Command[], from: GameState = holding()) => play(dice, commands, from, board);

/** 番の社長が、出目1で開始駅の隣の駅 `to` に止まる。 */
const stopAt = (to: string): Command[] => [roll, step(to), confirm];
const buyCard = (card: CardDefinition, discard?: number): Command =>
  discard === undefined ? { type: 'buyCard', card: card.id } : { type: 'buyCard', card: card.id, discard };
const sellCard = (index: number): Command => ({ type: 'sellCard', index });
const finishShopping: Command = { type: 'finishShopping' };

describe('カード売り場', () => {
  it('売り場のある駅に止まると、今月の品ぞろえの売り場が開く', () => {
    const { state, events } = run(stopAt('M'));
    expect(state.turn).toEqual({ phase: 'shopping' });
    expect(shopLineup(board, state).map((card) => card.id)).toEqual(FIRST_LINEUP);
    expect(events.at(-1)).toEqual({ type: 'cardShopOpened', president: 0, station: 'M', lineup: FIRST_LINEUP });
    // 売り場を出るまで、番は進まない。
    expect(state.currentIndex).toBe(0);
  });

  it('品ぞろえは4種で、価格のあるカードから重ならずに、売り場ごとに選ぶ', () => {
    expect(SHOP_LINEUP_SIZE).toBe(4);
    // 出目1(乱数の値 1/12)ならいつも候補の先頭を、出目6(乱数の値 11/12)ならいつも候補の最後を選ぶ。
    const last = ['rapidPass', 'express', 'step', 'blow'];
    expect(drawShopLineups(board, diceSequence(1), 0).lineups).toEqual({ M: FIRST_LINEUP, P: FIRST_LINEUP });
    expect(drawShopLineups(board, diceSequence(1, 1, 1, 1, 6, 6, 6, 6), 0).lineups).toEqual({ M: FIRST_LINEUP, P: last });
  });

  it('品ぞろえは月の間は変わらず、買われても売り切れず、次の月の初めに抽選し直す', () => {
    // 出目1で進め、2人とも M に止まる。1人目が買ったカードを、2人目も買える。
    const first = run([...stopAt('M'), buyCard(STEP), finishShopping]);
    expect(first.state.shopLineups.M).toEqual(FIRST_LINEUP);
    const second = run([...stopAt('M'), buyCard(STEP)], first.state);
    expect(second.state.presidents[1]!.hand).toEqual([held(STEP)]);
    const next = play(diceSequence(6), [finishShopping], second.state, board).state;
    expect(next.elapsedMonths).toBe(1);
    expect(next.shopLineups.M).toEqual(['rapidPass', 'express', 'step', 'blow']);
  });

  it('売り場に置けるカードが4種より少なければ、全部を並べる', () => {
    const small: Board = { ...board, cards: [RAPID, NIGHT_TRAIN, STEP] };
    const { state } = play(dice, stopAt('M'), newGame(twoPresidents, 0, small), small);
    expect(shopLineup(small, state).map((card) => card.id)).toEqual(['rapid', 'step']);
  });

  it('売り場のない駅では、売り場は開かない', () => {
    const afterM = run([...stopAt('M'), finishShopping]);
    // 2人目は開始駅から M へ、1人目は M から N へ進む。
    const { state, events } = run([...stopAt('M'), finishShopping, roll, step('N'), confirm], afterM.state);
    expect(events.filter((e) => e.type === 'cardShopOpened')).toHaveLength(1);
    expect(state.turn).toEqual({ phase: 'awaitingRoll' });
  });

  it('売り場のある駅と、売り場に置けるカードは、盤面データで決まる', () => {
    expect(['S', 'M', 'N', 'P'].map((id) => hasCardShop(board, id))).toEqual([false, true, false, true]);
    expect(shopCards(board).map((card) => card.id)).toEqual(['rapid', 'rapidPass', 'express', 'step', 'blow']);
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

  describe('まとめて買う', () => {
    const buyCards = (...cards: CardDefinition[]): Command => ({ type: 'buyCards', cards: cards.map((c) => c.id) });

    it('選んだカードが並べた順に手札に加わり、合計の価格だけ所持金が減る', () => {
      const { state, events } = run([...stopAt('M'), buyCards(RAPID, STEP, RAPID)]);
      expect(state.presidents[0]!.hand).toEqual([held(RAPID), held(STEP), held(RAPID)]);
      expect(state.presidents[0]!.money).toBe(500 * MAN);
      expect(events.filter((e) => e.type === 'cardBought').map((e) => e.type === 'cardBought' && e.card)).toEqual([
        'rapid',
        'step',
        'rapid',
      ]);
      // 買ったあとも売り場にいる。
      expect(state.turn.phase).toBe('shopping');
    });

    it('合計の価格が所持金を超えるなら、1枚も買わない', () => {
      const before = run(stopAt('M'));
      const { state, events } = run([buyCards(RAPID_PASS, RAPID_PASS, RAPID)], before.state);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'cannotAfford' }]);
      expect(state).toBe(before.state);
    });

    it('買ったあとの手札が上限を超えるなら、1枚も買わない', () => {
      const hand = Array.from({ length: HAND_LIMIT - 1 }, () => held(BLOW));
      const before = run(stopAt('M'), holding(...hand));
      const { state, events } = run([buyCards(STEP, STEP)], before.state);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'handFull' }]);
      expect(state).toBe(before.state);
    });

    it('品ぞろえにないカードが混じっていれば、1枚も買わない', () => {
      const before = run(stopAt('M'));
      const { state, events } = run([buyCards(RAPID, BLOW)], before.state);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notSoldAtShop' }]);
      expect(state).toBe(before.state);
    });

    it('何も選んでいなければ買えない', () => {
      const before = run(stopAt('M'));
      expect(run([buyCards()], before.state).events).toEqual([{ type: 'commandRejected', reason: 'nothingSelected' }]);
    });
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

  it('品ぞろえにないカードは買えない', () => {
    const atM = run(stopAt('M'));
    for (const card of [BLOW, NIGHT_TRAIN]) {
      expect(run([buyCard(card)], atM.state).events).toEqual([
        { type: 'commandRejected', reason: 'notSoldAtShop' },
      ]);
    }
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
    expect(events).toEqual([{ type: 'cardShopOpened', president: 0, station: 'P', lineup: FIRST_LINEUP }]);
  });

  describe('手札を売る', () => {
    it('売り場での価格の1/4で売れ、手札から除かれる。品ぞろえにないカードも売れる(300万円の1/4 は、四捨五入して80万円)', () => {
      const { state, events } = run([...stopAt('M'), sellCard(1)], holding(held(RAPID), held(BLOW)));
      expect(state.presidents[0]!.hand).toEqual([held(RAPID)]);
      expect(state.presidents[0]!.money).toBe(1080 * MAN);
      expect(events.at(-1)).toEqual({ type: 'cardSold', president: 0, card: 'blow', price: 80 * MAN, money: 1080 * MAN });
    });

    it('売り値は10万円単位に四捨五入する。定期券は残りの回数にかかわらず同じ', () => {
      // 500万円の1/4 は 125万円なので、130万円。
      const { state } = run([...stopAt('M'), sellCard(0)], holding(held(RAPID_PASS, 2)));
      expect(state.presidents[0]!.money).toBe(1130 * MAN);
    });

    it('続けて売ったり買ったりでき、売り場にいる間は番が進まない', () => {
      const { state } = run(
        [...stopAt('M'), sellCard(0), sellCard(0), buyCard(STEP)],
        holding(held(EXPRESS), held(EXPRESS)),
      );
      expect(state.presidents[0]!.hand).toEqual([held(STEP)]);
      expect(state.presidents[0]!.money).toBe(1900 * MAN);
      expect(state.turn.phase).toBe('shopping');
    });

    it('価格のないカードは売れない', () => {
      const before = run(stopAt('M'), holding(held(NIGHT_TRAIN))).state;
      const { state, events } = run([sellCard(0)], before);
      expect(events).toEqual([{ type: 'commandRejected', reason: 'notSellable' }]);
      expect(state).toBe(before);
    });

    it('手札にない番号は売れない。売り場にいないときは売れない', () => {
      const atM = run(stopAt('M'), holding(held(RAPID))).state;
      expect(run([sellCard(1)], atM).events).toEqual([{ type: 'commandRejected', reason: 'noSuchCard' }]);
      expect(run([sellCard(0)], holding(held(RAPID))).events).toEqual([
        { type: 'commandRejected', reason: 'notShopping' },
      ]);
    });

    it('売り値は、ダイヤ改正で上がった価格の1/4', () => {
      const revised: GameState = { ...holding(), elapsedMonths: 16 * 12 };
      expect(cardSalePriceOf(holding(), RAPID)).toBe(50 * MAN);
      expect(cardSalePriceOf(revised, RAPID)).toBe(100 * MAN);
      expect(cardSalePriceOf(revised, NIGHT_TRAIN)).toBeNull();
    });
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
