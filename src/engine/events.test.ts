import { describe, expect, it } from 'vitest';
import { monthly, noMischief } from '../board/testing';
import {
  MAN,
  MONTHS,
  type Board,
  type Property,
  type RandomEventDefinition,
  type Square,
} from '../board/types';
import { loadBundledBoard } from '../board/bundled';
import { chooseCommand } from '../cpu/cpu';
import { availableSteps, distanceToDestination, type GameState } from './engine';
import { drawMonthlyEvent } from './events';
import { attachToFarthest } from './kobold';
import { planRoutes } from './route';
import { confirm, diceSequence, newGame, play, REMOTE_STATION, roll, step, valueSequence } from './testing';

const property = (id: string, price: number, industry: Property['industry'] = 'food'): Property => ({
  id,
  name: id,
  industry,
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

const plus = (id: string): Square => ({ id, kind: 'plus', lat: 0, lon: 0 });

const event = (
  id: string,
  months: RandomEventDefinition['months'],
  chance: number,
  effect: RandomEventDefinition['effect'],
): RandomEventDefinition => ({
  id,
  name: id,
  description: id,
  lesson: id,
  months,
  chance,
  effect,
});

/** 12月だけ、S–N の区間が通れなくなる(30%)。 */
const SNOW = event('snow', [12], 0.3, { kind: 'closeSections', sections: [{ from: 'S', to: 'N' }] });
/** 12月・1月に、N と E の物件の持ち主が5%を払う(50%)。 */
const FLOOD = event('flood', [12, 1], 0.5, {
  kind: 'ownersPay',
  target: { stations: ['N', 'E'] },
  percent: 5,
});
/** 5・6月に、物件 N-2 の持ち主が30%を受け取る(40%)。 */
const BLOOM = event('bloom', [5, 6], 0.4, {
  kind: 'ownersEarn',
  target: { properties: ['N-2'] },
  percent: 30,
});
/** 7月に、N と E の観光の物件の持ち主が10%を受け取る(40%)。 */
const SUMMER = event('summer', [7], 0.4, {
  kind: 'ownersEarn',
  target: { stations: ['N', 'E'], industry: 'tourism' },
  percent: 10,
});

/**
 * 盤面。s1・s2・e1・e2 はプラスマス。
 *
 *   S(開始駅) - s1 - s2 - N(物件 N-1 観光・N-2 食品)
 *   S - e1 - e2 - E(物件 E-1 観光) - N    E と N は直接つながる
 *   Z(どこともつながっていない駅)
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    station('N', [property('N-1', 1000 * MAN, 'tourism'), property('N-2', 2000 * MAN)]),
    station('E', [property('E-1', 3000 * MAN, 'tourism')]),
    station(REMOTE_STATION),
    plus('s1'),
    plus('s2'),
    plus('e1'),
    plus('e2'),
  ],
  links: [
    { a: 'S', b: 's1' },
    { a: 's1', b: 's2' },
    { a: 's2', b: 'N' },
    { a: 'S', b: 'e1' },
    { a: 'e1', b: 'e2' },
    { a: 'e2', b: 'E' },
    { a: 'E', b: 'N' },
  ],
  squareAmounts: {
    plus: monthly(() => [100 * MAN]),
    minus: monthly(() => [100 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [
    { id: 'charter', name: 'charter', description: 'charter', effect: { kind: 'charter', range: 2 }, weight: 1 },
  ],
  kobold: noMischief,
  events: [SNOW, FLOOD, BLOOM, SUMMER],
};

/** 1年目の4月から何か月目か。 */
const MONTHS_SINCE_APRIL: Record<number, number> = { 4: 0, 5: 1, 6: 2, 7: 3, 11: 7, 12: 8, 1: 9 };

/** 1年目の month 月の、社長2人のゲーム。目的地は、だれも着けない駅。 */
const game = (month: number, rest: Partial<GameState> = {}): GameState => ({
  ...newGame(undefined, 0, board),
  elapsedMonths: MONTHS_SINCE_APRIL[month]!,
  ...rest,
});

describe('ランダムイベントの抽選', () => {
  /** 社長0が N の物件を持っている(お金が動くイベントが起こせる)。 */
  const owned: Partial<GameState> = { owners: { 'N-1': 0 } };

  it('条件に合うイベントがない月は、何も起きず、乱数も使わない', () => {
    const state = game(4);
    expect(drawMonthlyEvent(board, state, valueSequence(0))).toEqual({ state, events: [] });
  });

  it('条件に合う月に、確率より小さい値が出ると起きる', () => {
    const { state, events } = drawMonthlyEvent(board, game(12), valueSequence(0.29));
    expect(events).toEqual([{ type: 'randomEvent', eventId: 'snow', changes: [] }]);
    expect(state.closedSections).toEqual([{ from: 'S', to: 'N' }]);
  });

  it('1か月に起きるのは1つまでで、表の上のものから抽選し、当たったところで止める', () => {
    const { state, events } = drawMonthlyEvent(board, game(12), valueSequence(0.1, 0.1));
    expect(events.map((e) => e.type === 'randomEvent' && e.eventId)).toEqual(['snow']);
    expect(state.rngState).toBe(1);
  });

  it('上のイベントが外れたら、次のイベントを抽選する', () => {
    const { events } = drawMonthlyEvent(board, game(12, owned), valueSequence(0.3, 0.49));
    expect(events.map((e) => e.type === 'randomEvent' && e.eventId)).toEqual(['flood']);
  });

  it('どれも外れたら、何も起きない', () => {
    const { state, events } = drawMonthlyEvent(board, game(12, owned), valueSequence(0.9, 0.9));
    expect(events).toEqual([]);
    expect(state.rngState).toBe(2);
    expect(state.closedSections).toEqual([]);
  });

  it('盤面にイベントがなければ、何も起きない', () => {
    const state = game(12);
    expect(drawMonthlyEvent({ ...board, events: undefined }, state, valueSequence(0))).toEqual({
      state,
      events: [],
    });
  });
});

describe('お金が動くイベント', () => {
  it('持ち主が、持っている対象の物件の定価の合計の割合を払う(年数の補正値は掛けない)', () => {
    const state = game(1, { owners: { 'N-1': 0, 'E-1': 0, 'N-2': 1 }, elapsedMonths: 9 + 12 });
    const { state: after, events } = drawMonthlyEvent(board, state, valueSequence(0));
    // 社長0: (1000万 + 3000万) × 5% = 200万。社長1: 2000万 × 5% = 100万。
    expect(events).toEqual([
      {
        type: 'randomEvent',
        eventId: 'flood',
        changes: [
          { president: 0, amount: -200 * MAN, money: 1000 * MAN - 200 * MAN },
          { president: 1, amount: -100 * MAN, money: 1000 * MAN - 100 * MAN },
        ],
      },
    ]);
    expect(after.presidents.map((p) => p.money)).toEqual([800 * MAN, 900 * MAN]);
  });

  it('払う金額は、社長ごとに10万円未満を四捨五入する。払って借金になることもある', () => {
    const cheap: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'N' ? station('N', [property('N-1', 1050 * MAN), property('N-2', 2000 * MAN)]) : s,
      ),
    };
    const state = game(1, { owners: { 'N-1': 0 } });
    const poor = { ...state, presidents: state.presidents.map((p) => ({ ...p, money: 0 })) };
    const { events } = drawMonthlyEvent(cheap, poor, valueSequence(0));
    // 1050万 × 5% = 52.5万 → 50万。
    expect(events).toEqual([
      { type: 'randomEvent', eventId: 'flood', changes: [{ president: 0, amount: -50 * MAN, money: -50 * MAN }] },
    ]);
  });

  it('物件を挙げたイベントでは、その物件の持ち主だけが受け取る', () => {
    const state = game(5, { owners: { 'N-1': 0, 'N-2': 1 } });
    const { events } = drawMonthlyEvent(board, state, valueSequence(0));
    expect(events).toEqual([
      {
        type: 'randomEvent',
        eventId: 'bloom',
        changes: [{ president: 1, amount: 600 * MAN, money: 1600 * MAN }],
      },
    ]);
  });

  it('業種を決めたイベントでは、対象の駅のその業種の物件の持ち主だけが受け取る', () => {
    const state = game(7, { owners: { 'N-1': 0, 'N-2': 1, 'E-1': 1 } });
    const { events } = drawMonthlyEvent(board, state, valueSequence(0));
    // 社長0: N-1(観光)1000万 × 10%。社長1: E-1(観光)3000万 × 10%。N-2 は食品なので数えない。
    expect(events).toEqual([
      {
        type: 'randomEvent',
        eventId: 'summer',
        changes: [
          { president: 0, amount: 100 * MAN, money: 1100 * MAN },
          { president: 1, amount: 300 * MAN, money: 1300 * MAN },
        ],
      },
    ]);
  });

  it('対象の物件に持ち主がいなければ、イベントは起きず、抽選もしない', () => {
    const state = game(7);
    expect(drawMonthlyEvent(board, state, valueSequence(0))).toEqual({ state, events: [] });
  });

  it('持ち主がいなくて起きないイベントは飛ばし、下のイベントを抽選する', () => {
    // 12月: 大雪が外れ、増水(N・E の物件)は持ち主がいないので飛ばす。抽選は大雪の1回だけ。
    const { state, events } = drawMonthlyEvent(board, game(12), valueSequence(0.9, 0));
    expect(events).toEqual([]);
    expect(state.rngState).toBe(1);
  });
});

describe('月の初めのイベント', () => {
  /** 11月の最後の番(社長1)が E にいて、出目1で N に止まって番を終える。 */
  const endNovember = (from: GameState) =>
    play(
      diceSequence(1),
      [roll, step('N'), confirm, { type: 'finishBuying' }],
      {
        ...from,
        currentIndex: 1,
        presidents: from.presidents.map((p, i) => (i === 1 ? { ...p, position: 'E' } : p)),
      },
      board,
    );

  it('新しい月が始まると、その月のイベントを抽選し、月の始まりに続けて知らせる', () => {
    const { state, events } = endNovember(game(11));
    const types = events.map((e) => e.type);
    const started = types.indexOf('monthStarted');
    expect(types.slice(started)).toEqual(['monthStarted', 'randomEvent', 'turnStarted']);
    expect(state.closedSections).toEqual([{ from: 'S', to: 'N' }]);
  });

  it('通れない区間は、その月の終わりまで続き、次の月の初めに元に戻る', () => {
    const december = game(12, { closedSections: [{ from: 'S', to: 'N' }] });
    const { state } = endNovember(december);
    expect(state.elapsedMonths).toBe(9);
    expect(state.closedSections).toEqual([]);
  });
});

describe('区間が通れないとき', () => {
  const closed: Partial<GameState> = { closedSections: [{ from: 'S', to: 'N' }] };
  /** 社長0が from にいて、出目 face で動き始めた状態。 */
  const moving = (from: string, face: number, rest: Partial<GameState> = closed) => {
    const state = game(12, rest);
    return play(
      diceSequence(face),
      [roll],
      { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, position: from } : p)) },
      board,
    ).state;
  };

  it('駅から、通れない区間のマスには入れない', () => {
    const state = moving('S', 2);
    expect(availableSteps(board, state).map((s) => s.to)).toEqual(['e1']);
    const { events } = play(diceSequence(2), [step('s1')], state, board);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'sectionClosed' }]);
  });

  it('区間のもう一方の駅からも入れない', () => {
    const state = moving('N', 1);
    expect(availableSteps(board, state).map((s) => s.to)).toEqual(['E']);
  });

  /**
   * 12月に、社長0が S から出目1で e1 に止まって番を終え、社長1(at にいる)の番になる。
   * closedSections は、その月に通れない区間。
   */
  const handOver = (at: string, closedSections: GameState['closedSections']) => {
    const state = game(12, { closedSections });
    return play(
      diceSequence(1),
      [roll, step('e1'), confirm],
      { ...state, presidents: state.presidents.map((p, i) => (i === 1 ? { ...p, position: at } : p)) },
      board,
    );
  };

  it('いる駅から出る区間がすべて通れない社長は、その月は休みになる', () => {
    // N から出る区間は、S–N と E–N の2つ。
    const { state, events } = handOver('N', [
      { from: 'S', to: 'N' },
      { from: 'E', to: 'N' },
    ]);
    expect(events).toContainEqual({ type: 'turnBlocked', president: 1 });
    expect(events.some((e) => e.type === 'turnStarted' && e.president === 1)).toBe(false);
    // 社長1の番が飛ばされて、次の月の社長0の番になる。
    expect(state.elapsedMonths).toBe(MONTHS_SINCE_APRIL[1]);
    expect(state.currentIndex).toBe(0);
    expect(state.presidents[1]!.position).toBe('N');
  });

  it('通れない区間の途中にいる社長は、番が来るとサイコロを振れて、どちら向きにも進める', () => {
    const handed = handOver('s1', [{ from: 'S', to: 'N' }]);
    expect(handed.events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
    const { state } = play(diceSequence(1), [roll], handed.state, board);
    expect(availableSteps(board, state).map((s) => s.to).sort()).toEqual(['S', 's2']);
  });

  describe('出目の数だけ進んで止まれるマスがないとき', () => {
    /**
     * S–N と E–N が通れない12月に、社長0が s1 にいて、出目 face を振る。
     * s1 から動けるのは、S 側へ S・e1・e2・E の4マス、s2 側へ s2・N の2マスまで。
     */
    const rollAt = (face: number) => {
      const state = game(12, { closedSections: [{ from: 'S', to: 'N' }, { from: 'E', to: 'N' }] });
      return play(
        diceSequence(face),
        [roll],
        { ...state, presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, position: 's1' } : p)) },
        board,
      );
    };

    it('その月は休みになり、動かずに次の社長の番になる', () => {
      const { state, events } = rollAt(5);
      expect(events).toEqual([
        { type: 'diceRolled', value: 5, faces: [5] },
        { type: 'turnBlocked', president: 0 },
        { type: 'turnStarted', president: 1 },
      ]);
      expect(state.presidents[0]!.position).toBe('s1');
      expect(state.currentIndex).toBe(1);
    });

    it('動けるマス数までの出目なら、休みにならずに進める', () => {
      const { state, events } = rollAt(4);
      expect(events.some((e) => e.type === 'turnBlocked')).toBe(false);
      expect(state.turn.phase).toBe('moving');
    });

    /** 同じ状況で、サイコロの代わりに、steps 歩進むカードを使う。 */
    const useStepsCard = (steps: number) => {
      const withCard: Board = {
        ...board,
        cards: [{ id: 'walk', name: 'walk', description: 'walk', effect: { kind: 'steps', steps }, weight: 1 }],
      };
      const state = game(12, { closedSections: [{ from: 'S', to: 'N' }, { from: 'E', to: 'N' }] });
      return play(
        diceSequence(1),
        [{ type: 'useCard', index: 0 }],
        {
          ...state,
          presidents: state.presidents.map((p, i) =>
            i === 0 ? { ...p, position: 's1', hand: [{ card: 'walk', remainingUses: 1 }] } : p,
          ),
        },
        withCard,
      );
    };

    it('カードで始めた移動でも、その月は休みになる(カードは使ったことになる)', () => {
      const { state, events } = useStepsCard(5);
      expect(events).toEqual([
        { type: 'cardUsed', president: 0, card: 'walk', usedUp: true },
        { type: 'turnBlocked', president: 0 },
        { type: 'turnStarted', president: 1 },
      ]);
      expect(state.presidents[0]!.position).toBe('s1');
      expect(state.presidents[0]!.hand).toEqual([]);
    });

    it('カードの歩数が動けるマス数までなら、進める', () => {
      const { state, events } = useStepsCard(4);
      expect(events.some((e) => e.type === 'turnBlocked')).toBe(false);
      expect(state.turn.phase).toBe('moving');
    });
  });

  it('いる駅から出る区間が1つでも通れれば、休みにならない', () => {
    const { state, events } = handOver('N', [{ from: 'S', to: 'N' }]);
    expect(events.some((e) => e.type === 'turnBlocked')).toBe(false);
    expect(events.at(-1)).toEqual({ type: 'turnStarted', president: 1 });
    expect(state.currentIndex).toBe(1);
  });

  it('駅どうしが直接つながる区間は、どちら向きにも通れない', () => {
    const direct = { closedSections: [{ from: 'E', to: 'N' }] };
    expect(availableSteps(board, moving('E', 1, direct)).map((s) => s.to)).toEqual(['e2']);
    expect(availableSteps(board, moving('N', 1, direct)).map((s) => s.to)).toEqual(['s2']);
  });

  it('止まれるマスと経路も、通れない区間を避ける', () => {
    const squares = (state: GameState) => planRoutes(board, state).stops.map((s) => s.square);
    expect(squares(moving('S', 2, {}))).toEqual(['s2', 'e2']);
    expect(squares(moving('S', 2))).toEqual(['e2']);
  });

  it('目的地までのマス数は、通れない区間を避けて数える', () => {
    const toN = { destination: 'N' };
    expect(distanceToDestination(board, game(12, toN), 'S')).toBe(3);
    expect(distanceToDestination(board, game(12, { ...toN, ...closed }), 'S')).toBe(4);
  });

  it('目的地までの道がすべて閉ざされたときは、通れない区間も通れるものとして数える', () => {
    const blocked = game(12, {
      destination: 'N',
      closedSections: [
        { from: 'S', to: 'N' },
        { from: 'E', to: 'N' },
      ],
    });
    expect(distanceToDestination(board, blocked, 'S')).toBe(3);
  });

  it('コボルトが付く相手は、通れない区間も通れるものとして、目的地から最も遠い社長に決める', () => {
    // 社長1(S)と社長2(e1)は、通れない区間を数えなければ、どちらも目的地 N から3マス。
    // 避けて数えると S は4マスになるが、同じ距離として抽選し、値 0.99 で後の社長2に付く。
    const setup = {
      presidents: [
        { name: 'あか', color: 'red' as const },
        { name: 'あお', color: 'blue' as const },
        { name: 'みどり', color: 'green' as const },
      ],
      years: 5,
    };
    const start = newGame(setup, 0, board);
    const positions = ['N', 'S', 'e1'];
    const state: GameState = {
      ...start,
      ...closed,
      destination: 'N',
      presidents: start.presidents.map((p, i) => ({ ...p, position: positions[i]! })),
    };
    expect(attachToFarthest(board, state, 0, valueSequence(0.99)).state.kobold).toBe(2);
  });

  it('CPU は、通れない区間を避けて目的地に近づく', () => {
    const cpu = (rest: Partial<GameState>) => {
      const state = moving('S', 2, { destination: 'N', ...rest });
      return chooseCommand(board, state, undefined);
    };
    expect(cpu({})).toEqual({ type: 'step', to: 's1' });
    expect(cpu(closed)).toEqual({ type: 'step', to: 'e1' });
  });

  it('チャーター機のカードで、通れない区間の途中のマスには移動しない', () => {
    const landed = new Set<string>();
    for (let value = 0; value < 1; value += 0.05) {
      const state = game(12, { destination: 'N', ...closed });
      const holding = {
        ...state,
        presidents: state.presidents.map((p, i) =>
          i === 0 ? { ...p, hand: [{ card: 'charter', remainingUses: 1 }] } : p,
        ),
      };
      const { state: after } = play(valueSequence(value), [{ type: 'useCard', index: 0 }], holding, board);
      landed.add(after.presidents[0]!.position);
    }
    expect([...landed].sort()).toEqual(['E', 'N', 'e2']);
  });
});

describe('同梱のランダムイベント', () => {
  const bundled = loadBundledBoard();
  const definitions = bundled.events ?? [];
  /** 1年目の4月から何か月目か(month 月)。 */
  const sinceApril = (month: number) => (month + 12 - 4) % 12;

  it.each(definitions.map((d) => [d.name, d] as const))(
    '「%s」は、条件の月にだけ起き、承認された効果を及ぼす',
    (_name, definition) => {
      const index = definitions.indexOf(definition);
      // 社長0が全物件を持つ。上のイベントは外れ、このイベントだけが当たる値を出す。
      const owners = Object.fromEntries(
        bundled.squares.flatMap((s) => (s.kind === 'station' ? s.properties.map((p) => [p.id, 0]) : [])),
      );
      const start = newGame(undefined, 0, bundled);
      for (const month of MONTHS) {
        const state: GameState = { ...start, owners, elapsedMonths: sinceApril(month) };
        // 抽選するのは、その月が条件に合うイベントだけ。
        const values = definitions
          .filter((d) => d.months.includes(month))
          .map((d) => (definitions.indexOf(d) < index ? 0.999 : 0));
        const { state: after, events } = drawMonthlyEvent(bundled, state, valueSequence(...values));
        const happened = events.find((e) => e.type === 'randomEvent');
        const occurs = definition.months.includes(month) && happened?.eventId === definition.id;
        expect(occurs, `${month}月`).toBe(definition.months.includes(month));
        if (!occurs) continue;
        const { effect } = definition;
        if (effect.kind === 'closeSections') {
          expect(after.closedSections).toEqual(effect.sections);
          continue;
        }
        const change = happened.changes[0]!;
        expect(happened.changes).toHaveLength(1);
        expect(Math.sign(change.amount)).toBe(effect.kind === 'ownersPay' ? -1 : 1);
        expect(after.presidents[0]!.money).toBe(start.presidents[0]!.money + change.amount);
      }
    },
  );
});
