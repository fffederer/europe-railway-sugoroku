import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { monthly, noMischief } from '../board/testing';
import type { Board, CardDefinition, CardEffect, Property } from '../board/types';
import type { HeldCard } from '../engine/cards';
import {
  applyCommand,
  CPU_LEVELS,
  isOver,
  ownerOf,
  propertiesOf,
  startGame,
  type Command,
  type CpuLevel,
  type GameEvent,
  type GameSetup,
  type GameState,
  type President,
} from '../engine/engine';
import { mulberry32, type RandomSource } from '../engine/random';
import { diceSequence, newGame, REMOTE_STATION } from '../engine/testing';
import { chooseCommand, CPU_SETTINGS, type CpuSettings } from './cpu';

const MAN = 10_000;

const property = (id: string, price: number, ratePercent = 10): Property => ({
  id,
  name: id,
  industry: 'commerce',
  price,
  ratePercent,
  description: '',
  source: '',
});

const station = (id: string, properties: Property[] = []) =>
  ({ id, kind: 'station', lat: 0, lon: 0, nameKana: id, nameEn: id, properties }) as const;

/**
 * 環状の盤面。
 *
 *   T(駅) - P(プラス) - S(開始駅) - M(マイナス) - G(駅) - H(駅) - T
 *   Z(どこともつながっていない駅)
 *
 * T の物件は t1(400万円)と t2(800万円)、G の物件は g1(300万円)、H の物件は h1(300万円)。
 * プラスマス・マイナスマスの金額は、いつも 600万円。
 */
const board: Board = {
  startStationId: 'S',
  squares: [
    station('S'),
    { id: 'P', kind: 'plus', lat: 0, lon: 0 },
    { id: 'M', kind: 'minus', lat: 0, lon: 0 },
    station('T', [property('t1', 400 * MAN), property('t2', 800 * MAN)]),
    station('G', [property('g1', 300 * MAN)]),
    station('H', [property('h1', 300 * MAN)]),
    station(REMOTE_STATION),
  ],
  links: [
    { a: 'T', b: 'P' },
    { a: 'P', b: 'S' },
    { a: 'S', b: 'M' },
    { a: 'M', b: 'G' },
    { a: 'G', b: 'H' },
    { a: 'H', b: 'T' },
  ],
  squareAmounts: {
    plus: monthly(() => [600 * MAN]),
    minus: monthly(() => [600 * MAN]),
    yearlyGrowth: 0,
  },
  cards: [],
  kobold: noMischief,
};

const cpuSetup = (...levels: CpuLevel[]): GameSetup => ({
  presidents: levels.map((cpu, i) => ({
    name: `CPU${i + 1}`,
    color: (['red', 'blue', 'green', 'orange'] as const)[i]!,
    cpu,
  })),
  years: 3,
});

/** 手元に何も残さず、寄り道もしない CPU。目的地まで10マス以上できっぷを使い、目的地から4マス以内の社長を妨害する。 */
const plain: CpuSettings = {
  reserve: 0,
  detour: 0,
  quizAccuracy: 0,
  ticketDistance: 10,
  attackDistance: 4,
};

/** 番の社長(行動順の最初)を、決めた状態にしたゲーム。 */
function game(first: Partial<President>, rest: Partial<GameState> = {}): GameState {
  const state = newGame(cpuSetup('normal', 'normal'), 0, board);
  return {
    ...state,
    ...rest,
    presidents: state.presidents.map((p, i) => (i === 0 ? { ...p, ...first } : p)),
  };
}

/**
 * いまの番の社長の番が終わるまで、CPU の決めたコマンドを渡し続ける。
 * 受け付けられないコマンドが出たら、そこで失敗する。
 */
function playTurn(
  onBoard: Board,
  from: GameState,
  random: RandomSource,
  settings?: CpuSettings,
): { state: GameState; events: GameEvent[]; commands: Command[] } {
  let state = from;
  const events: GameEvent[] = [];
  const commands: Command[] = [];
  const president = from.currentIndex;
  const month = from.elapsedMonths;
  while (!isOver(state) && state.currentIndex === president && state.elapsedMonths === month) {
    const command = chooseCommand(onBoard, state, settings);
    const result = applyCommand(onBoard, state, command, random);
    const rejection = result.events.find((event) => event.type === 'commandRejected');
    if (rejection) throw new Error(`${JSON.stringify(command)} が ${rejection.reason} で断られた`);
    state = result.state;
    events.push(...result.events);
    commands.push(command);
    if (commands.length > 200) throw new Error('番が終わらない');
  }
  return { state, events, commands };
}

describe('CPU の移動', () => {
  it('番が来たら、サイコロを振る', () => {
    expect(chooseCommand(board, game({}), plain)).toEqual({ type: 'rollDice' });
  });

  it('目的地にぴったり止まれるなら、行く', () => {
    const { state, events } = playTurn(board, game({}, { destination: 'G' }), diceSequence(2), plain);
    expect(state.presidents[0]!.position).toBe('G');
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'G' });
  });

  it('寄り道をしない CPU は、目的地にいちばん近づくマスに止まる', () => {
    const { state } = playTurn(board, game({}, { destination: 'G' }), diceSequence(1), plain);
    expect(state.presidents[0]!.position).toBe('M');
  });

  it('寄り道の幅の中にプラスマスがあれば、マイナスマスを避けてプラスマスに止まる', () => {
    const detouring = { ...plain, detour: 2 };
    const { state } = playTurn(board, game({}, { destination: 'G' }), diceSequence(1), detouring);
    expect(state.presidents[0]!.position).toBe('P');
  });

  it('寄り道の幅を超えるマスには、寄らない', () => {
    const detouring = { ...plain, detour: 1 };
    const { state } = playTurn(board, game({}, { destination: 'G' }), diceSequence(1), detouring);
    expect(state.presidents[0]!.position).toBe('M');
  });

  it('資金に余裕があれば、物件を買える駅に止まる', () => {
    const { state } = playTurn(board, game({ position: 'T' }), diceSequence(1), plain);
    expect(state.presidents[0]!.position).toBe('H');
    expect(ownerOf(state, 'h1')).toBe(0);
  });

  it('資金が足りなければ、プラスマスに寄る', () => {
    const poor = game({ position: 'T', money: 100 * MAN });
    const { state } = playTurn(board, poor, diceSequence(1), plain);
    expect(state.presidents[0]!.position).toBe('P');
  });

  it('手元に残す金額を引くと買えないなら、資金が足りないものとして扱う', () => {
    const keeping = { ...plain, reserve: 800 * MAN };
    const { state } = playTurn(board, game({ position: 'T' }), diceSequence(1), keeping);
    expect(state.presidents[0]!.position).toBe('P');
  });
});

describe('CPU の物件の購入', () => {
  it('手元に残す金額を割らない範囲で、収益率の高い物件から買う', () => {
    const onBoard: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'H'
          ? station('H', [property('low', 300 * MAN, 5), property('high', 300 * MAN, 20), property('big', 900 * MAN, 50)])
          : s,
      ),
    };
    const keeping = { ...plain, reserve: 300 * MAN };
    const { state } = playTurn(onBoard, game({ position: 'T' }), diceSequence(1), keeping);
    // 1000万円のうち 700万円まで使える: big(900万円)は買えず、high と low を買う。
    expect(propertiesOf(onBoard, state, 0).map((p) => p.id)).toEqual(['low', 'high']);
    expect(state.presidents[0]!.money).toBe(400 * MAN);
  });

  it('買える物件がなければ、何も買わずに番を終える', () => {
    const { state, commands } = playTurn(
      board,
      game({ position: 'T', money: 100 * MAN }, { destination: 'H' }),
      diceSequence(1),
      { ...plain, reserve: 20_000 * MAN },
    );
    expect(state.presidents[0]!.position).toBe('H');
    expect(commands.at(-1)).toEqual({ type: 'finishBuying' });
    expect(propertiesOf(board, state, 0)).toEqual([]);
  });
});

describe('CPU の売却', () => {
  /** 社長0 が物件を持ち、マイナスマスの隣の S にいて、次に 1 を出してマイナスマスに止まる。 */
  const indebted = (money: number, owned: string[]): GameState =>
    game({ money }, { destination: 'G', owners: Object.fromEntries(owned.map((id) => [id, 0])) });

  it('借金になったら、所持金が0円以上に戻るまで物件を売る', () => {
    const { state } = playTurn(board, indebted(0, ['t1', 't2', 'g1']), diceSequence(1), plain);
    expect(state.presidents[0]!.position).toBe('M');
    expect(state.presidents[0]!.money).toBeGreaterThanOrEqual(0);
    expect(state.turn.phase).toBe('awaitingRoll');
  });

  it('1件で借金を返せるなら、返せる中でいちばん安い物件だけを売る', () => {
    // 借金は 600万円。t2(売値 400万円)では足りず、売値 600万円の x だけを売る。
    const onBoard: Board = {
      ...board,
      squares: board.squares.map((s) =>
        s.id === 'T'
          ? station('T', [property('t2', 800 * MAN), property('x', 1200 * MAN), property('y', 5000 * MAN)])
          : s,
      ),
    };
    const from = { ...indebted(0, ['t2', 'x', 'y']) };
    const { state } = playTurn(onBoard, from, diceSequence(1), plain);
    expect(propertiesOf(onBoard, state, 0).map((p) => p.id)).toEqual(['t2', 'y']);
    expect(state.presidents[0]!.money).toBe(0);
  });

  it('売っても足りなければ、すべて売って借金を持ち越す', () => {
    const { state, events } = playTurn(board, indebted(0, ['g1']), diceSequence(1), plain);
    expect(propertiesOf(board, state, 0)).toEqual([]);
    expect(state.presidents[0]!.money).toBe(-450 * MAN);
    expect(events.some((event) => event.type === 'debtCarried')).toBe(true);
  });
});

const card = (id: string, effect: CardEffect, uses?: CardDefinition['uses']): CardDefinition => ({
  id,
  name: id,
  description: '',
  effect,
  weight: 1,
  ...(uses ? { uses } : {}),
});

/**
 * カードのテスト用の盤面。物件のない駅 r0〜r23 が、この順に輪になっている。開始駅は r0。
 * r0 から r12 までは、どちら回りでも12マス。
 */
const ring: Board = {
  ...board,
  startStationId: 'r0',
  squares: Array.from({ length: 24 }, (_, i) => station(`r${i}`)),
  links: Array.from({ length: 24 }, (_, i) => ({ a: `r${i}`, b: `r${(i + 1) % 24}` })),
  cards: [
    card('ticket-2', { kind: 'dice', dice: 2 }),
    card('ticket-3', { kind: 'dice', dice: 3 }),
    card('ticket-5', { kind: 'dice', dice: 5 }),
    card('pass-3', { kind: 'dice', dice: 3 }, { min: 5, max: 7 }),
    card('steps-2', { kind: 'steps', steps: 2 }),
    card('steps-3', { kind: 'steps', steps: 3 }),
    card('steps-5', { kind: 'steps', steps: 5 }),
    card('night-train', { kind: 'warp', target: 'self' }),
    card('night-train-all', { kind: 'warp', target: 'all' }),
    card('charter', { kind: 'charter', range: 3 }),
    card('signal-failure', { kind: 'rest', target: 'one', months: { min: 3, max: 5 } }),
    card('suspension', { kind: 'rest', target: 'others', months: { min: 3, max: 5 } }),
    card('slow', { kind: 'slow', months: 3, maxFace: 3 }),
    card('blow', { kind: 'warp', target: 'one' }),
    card('blow-all', { kind: 'warp', target: 'others' }),
    card('fairy', { kind: 'passKobold' }),
    card('debt-relief', { kind: 'clearDebt' }),
  ],
};

const held = (id: string, remainingUses = 1): HeldCard => ({ card: id, remainingUses });

/**
 * 輪の盤面でのゲーム。社長を行動順に、決めた状態にする(番は最初の社長)。目的地は r12。
 * 何も決めない社長は r0 にいて、目的地まで12マス。
 */
function cardGame(presidents: Partial<President>[], rest: Partial<GameState> = {}): GameState {
  const state = newGame(cpuSetup(...presidents.map(() => 'normal' as const)), 0, ring);
  return {
    ...state,
    destination: 'r12',
    ...rest,
    presidents: state.presidents.map((p, i) => ({ ...p, ...presidents[i] })),
  };
}

/** 手札 cards を持つ番の社長が、次に出すコマンド。others は、ほかの社長の状態。 */
const choiceWith = (
  cards: string[],
  self: Partial<President> = {},
  others: Partial<President>[] = [{}],
  rest: Partial<GameState> = {},
): Command =>
  chooseCommand(
    ring,
    cardGame([{ ...self, hand: cards.map((id) => held(id)) }, ...others], rest),
    plain,
  );

const rollDice: Command = { type: 'rollDice' };

describe('CPU の移動のカード', () => {
  it('目的地まで遠ければ、サイコロを振る代わりにきっぷを使う', () => {
    expect(choiceWith(['ticket-3'])).toEqual({ type: 'useCard', index: 0 });
  });

  it('目的地が近ければ、きっぷを使わずにサイコロを振る', () => {
    expect(choiceWith(['ticket-3'], { position: 'r3' })).toEqual(rollDice);
  });

  it('きっぷで始めた移動も、最後まで進めて番を終える', () => {
    const from = cardGame([{ hand: [held('ticket-3')] }, {}]);
    const { state, commands } = playTurn(ring, from, diceSequence(4), plain);
    expect(commands[0]).toEqual({ type: 'useCard', index: 0 });
    // 4 が3個で12マス進み、目的地にぴったり止まる。
    expect(state.presidents[0]!.position).toBe('r12');
    expect(state.presidents[0]!.hand).toEqual([]);
  });

  it('進む数の見込みが、目的地までの距離にいちばん近いカードを選ぶ', () => {
    // 12マス先。サイコロ2個は7、3個は10.5、5個は17.5 進む見込み。
    expect(choiceWith(['ticket-2', 'ticket-3', 'ticket-5'])).toEqual({ type: 'useCard', index: 1 });
  });

  it('目的地を大きく通り過ぎるきっぷは、遠くても使わない', () => {
    // 7マス先。サイコロ5個は17.5 進む見込みで、サイコロ1個(3.5)より目的地から外れる。
    const settings = { ...plain, ticketDistance: 7 };
    const state = (cards: string[]): GameState =>
      cardGame([{ position: 'r5', hand: cards.map((id) => held(id)) }, {}]);
    expect(chooseCommand(ring, state(['ticket-5']), settings)).toEqual(rollDice);
    expect(chooseCommand(ring, state(['ticket-5', 'ticket-2']), settings)).toEqual({
      type: 'useCard',
      index: 1,
    });
  });

  it('定期券も、きっぷと同じように使う', () => {
    expect(choiceWith(['pass-3'])).toEqual({ type: 'useCard', index: 0 });
  });

  it('徐行の間は、出る目が小さいものとして、カードを選ぶ', () => {
    // 目は最大3なので、サイコロ3個は6、5個は10 進む見込み。
    const slow = { months: 2, maxFace: 3 };
    expect(choiceWith(['ticket-3', 'ticket-5'], { slow })).toEqual({ type: 'useCard', index: 1 });
  });

  it('マスきっぷは、目的地にちょうど届くときに使う', () => {
    const from = cardGame([{ position: 'r9', hand: [held('steps-2'), held('steps-3')] }, {}]);
    const { events, commands } = playTurn(ring, from, diceSequence(1), plain);
    expect(commands[0]).toEqual({ type: 'useCard', index: 1 });
    expect(events).toContainEqual({ type: 'destinationReached', president: 0, destination: 'r12' });
  });

  it('マスきっぷは、目的地にちょうど届かなければ使わない', () => {
    // 3マス先。2マスでは届かず、5マスでは(来た道を戻れないので)通り過ぎる。
    expect(choiceWith(['steps-2', 'steps-5'], { position: 'r9' })).toEqual(rollDice);
  });

  it('ちょうど届くマスきっぷは、遠くへ進むきっぷより先に使う', () => {
    const settings = { ...plain, ticketDistance: 3 };
    const state = cardGame([{ position: 'r9', hand: [held('ticket-2'), held('steps-3')] }, {}]);
    expect(chooseCommand(ring, state, settings)).toEqual({ type: 'useCard', index: 1 });
  });
});

describe('CPU の遠距離移動のカード', () => {
  it('目的地まで遠ければ、チャーター機カードを、きっぷより先に使う', () => {
    expect(choiceWith(['ticket-3', 'charter'])).toEqual({ type: 'useCard', index: 1 });
  });

  it('目的地が近ければ、チャーター機カードを使わない', () => {
    expect(choiceWith(['charter'], { position: 'r6' })).toEqual(rollDice);
  });

  it('ほかの駅のほうが目的地に近い見込みなら、夜行列車カードを使う', () => {
    expect(choiceWith(['night-train'])).toEqual({ type: 'useCard', index: 0 });
    expect(choiceWith(['night-train'], { position: 'r8' })).toEqual(rollDice);
  });

  it('着く駅が抽選の夜行列車カードより、きっぷを先に使う', () => {
    expect(choiceWith(['night-train', 'ticket-3'])).toEqual({ type: 'useCard', index: 1 });
  });

  it('一斉夜行カードは、自分が目的地からいちばん遠いときに使う', () => {
    expect(choiceWith(['night-train-all'], {}, [{ position: 'r5' }])).toEqual({
      type: 'useCard',
      index: 0,
    });
    // 自分は11マス、相手は12マス。
    expect(choiceWith(['night-train-all'], { position: 'r1' }, [{}])).toEqual(rollDice);
  });
});

describe('CPU の妨害・コボルト・借金のカード', () => {
  /** 相手1(行動順で1)は目的地まで2マス、相手2(行動順で2)は3マス。 */
  const near = [{ position: 'r10' }, { position: 'r15' }];

  it.each(['signal-failure', 'slow', 'blow'])(
    '%s は、目的地に近い社長のうち、いちばん近い1人に使う',
    (id) => {
      expect(choiceWith([id], {}, near)).toEqual({ type: 'useCard', index: 0, target: 1 });
    },
  );

  it.each(['suspension', 'blow-all'])('%s は、目的地に近い社長がいるときに使う', (id) => {
    expect(choiceWith([id], {}, near)).toEqual({ type: 'useCard', index: 0 });
  });

  it.each(['signal-failure', 'suspension', 'slow', 'blow', 'blow-all'])(
    '%s は、目的地に近い社長がいなければ使わない',
    (id) => {
      // 相手は目的地まで8マスで、妨害する距離(4マス)より遠い。
      expect(choiceWith([id], {}, [{ position: 'r4' }])).toEqual(rollDice);
    },
  );

  it('自分のほうが目的地に近ければ、妨害しない', () => {
    expect(choiceWith(['blow'], { position: 'r11' }, [{ position: 'r10' }])).toEqual(rollDice);
  });

  it('休みの社長は妨害せず、次に近い社長を選ぶ', () => {
    const resting = [{ position: 'r10', restMonths: 2 }, { position: 'r15' }];
    expect(choiceWith(['signal-failure'], {}, resting)).toEqual({
      type: 'useCard',
      index: 0,
      target: 2,
    });
    expect(choiceWith(['suspension'], {}, [{ position: 'r10', restMonths: 2 }])).toEqual(rollDice);
  });

  it('徐行カードは、すでに徐行の社長には使わない', () => {
    const slowed = [{ position: 'r10', slow: { months: 2, maxFace: 3 } }];
    expect(choiceWith(['slow'], {}, slowed)).toEqual(rollDice);
  });

  it('妨害のカードは、きっぷより先に使う', () => {
    expect(choiceWith(['ticket-3', 'blow'], {}, near)).toEqual({
      type: 'useCard',
      index: 1,
      target: 1,
    });
  });

  it('コボルトが付いていたら、妖精おまかせカードで、総資産のいちばん多い社長に移す', () => {
    const others = [{ money: 2000 * MAN }, { money: 9000 * MAN }];
    expect(choiceWith(['fairy'], {}, others, { kobold: 0 })).toEqual({
      type: 'useCard',
      index: 0,
      target: 2,
    });
  });

  it('コボルトが付いていなければ、妖精おまかせカードを使わない', () => {
    expect(choiceWith(['fairy'], {}, [{}], { kobold: 1 })).toEqual(rollDice);
  });

  it('借金があれば、債務免除カードを使う', () => {
    const from = cardGame([{ money: -500 * MAN, hand: [held('debt-relief')] }, {}]);
    const { state, commands } = playTurn(ring, from, diceSequence(1), plain);
    expect(commands).toEqual([{ type: 'useCard', index: 0 }]);
    expect(state.presidents[0]!.money).toBe(0);
  });

  it('借金がなければ、債務免除カードを使わない', () => {
    expect(choiceWith(['debt-relief'])).toEqual(rollDice);
  });

  it('選んだ妨害のカードを、エンジンが受け付ける', () => {
    const from = cardGame([{ hand: [held('signal-failure')] }, { position: 'r10' }]);
    const { state } = playTurn(ring, from, diceSequence(1), plain);
    expect(state.presidents[1]!.restMonths).toBeGreaterThan(0);
  });
});

describe('CPU が捨てるカード', () => {
  const discarding = (cards: string[]): GameState =>
    cardGame([{ hand: cards.map((id) => held(id)) }, {}], { turn: { phase: 'discarding' } });
  const discardFrom = (cards: string[]): Command => chooseCommand(ring, discarding(cards), plain);

  it('手札が上限を超えたら、いちばん値打ちの低いカードを捨てる', () => {
    // マスきっぷが、きっぷや妨害のカードより値打ちが低く、その中でも進む数の少ないものが低い。
    expect(
      discardFrom(['ticket-3', 'blow', 'steps-5', 'steps-2', 'charter', 'pass-3', 'slow', 'fairy', 'ticket-5']),
    ).toEqual({ type: 'discardCard', index: 3 });
  });

  it('きっぷは、振るサイコロの少ないものから捨て、同じ数なら定期券を残す', () => {
    expect(
      discardFrom(['pass-3', 'ticket-5', 'ticket-3', 'signal-failure', 'suspension', 'charter', 'blow', 'slow', 'fairy']),
    ).toEqual({ type: 'discardCard', index: 2 });
  });

  it('捨てたあと、番が進む', () => {
    const hand = Array.from({ length: 9 }, () => 'ticket-2');
    const { state } = playTurn(ring, discarding(hand), diceSequence(1), plain);
    expect(state.presidents[0]!.hand).toHaveLength(8);
    expect(state.currentIndex).toBe(1);
  });
});

describe('CPU のカード売り場', () => {
  it('売り場では、何も買わずに出る', () => {
    const shopping = game({}, { turn: { phase: 'shopping' } });
    expect(chooseCommand(board, shopping, plain)).toEqual({ type: 'finishShopping' });
  });
});

describe('CPU の強さ', () => {
  it('強いほど、近い目的地にもきっぷを使い、目的地から遠い社長も妨害する', () => {
    const [weak, normal, strong] = CPU_LEVELS.map((level) => CPU_SETTINGS[level]);
    expect(weak!.ticketDistance).toBeGreaterThan(normal!.ticketDistance);
    expect(normal!.ticketDistance).toBeGreaterThan(strong!.ticketDistance);
    expect(weak!.attackDistance).toBeLessThan(normal!.attackDistance);
    expect(normal!.attackDistance).toBeLessThan(strong!.attackDistance);
  });

  it('強さによって、同じ手札でもカードを使うかどうかが変わる', () => {
    // 目的地まで12マス。つよい CPU はきっぷを使い、よわい CPU はサイコロを振る。
    const start = (level: CpuLevel): GameState => {
      const state = newGame(cpuSetup(level, level), 0, ring);
      return {
        ...state,
        destination: 'r12',
        presidents: state.presidents.map((p) => ({ ...p, hand: [held('ticket-3')] })),
      };
    };
    expect(chooseCommand(ring, start('weak'))).toEqual({ type: 'rollDice' });
    expect(chooseCommand(ring, start('strong'))).toEqual({ type: 'useCard', index: 0 });
  });

  it('3段階は同じ項目の表で、強いほど手元に残す金額が少なく、寄り道の幅が広く、クイズの正答率が高い', () => {
    const [weak, normal, strong] = CPU_LEVELS.map((level) => CPU_SETTINGS[level]);
    expect(Object.keys(weak!)).toEqual(Object.keys(strong!));
    expect(weak!.reserve).toBeGreaterThan(normal!.reserve);
    expect(normal!.reserve).toBeGreaterThan(strong!.reserve);
    expect(weak!.detour).toBeLessThan(normal!.detour);
    expect(normal!.detour).toBeLessThan(strong!.detour);
    expect(weak!.quizAccuracy).toBeLessThan(normal!.quizAccuracy);
    expect(normal!.quizAccuracy).toBeLessThan(strong!.quizAccuracy);
  });

  it('番の社長の強さの表で判断する', () => {
    // よわい CPU は寄り道をせずマイナスマスへ、つよい CPU はプラスマスへ寄る。
    const start = (level: CpuLevel): GameState => ({
      ...newGame(cpuSetup(level, level), 0, board),
      destination: 'G',
    });
    expect(playTurn(board, start('weak'), diceSequence(1)).state.presidents[0]!.position).toBe('M');
    expect(playTurn(board, start('strong'), diceSequence(1)).state.presidents[0]!.position).toBe('P');
  });

  it('設定した強さは、行動順を抽選したあとも、その社長に付いている', () => {
    const setup = cpuSetup('weak', 'strong');
    setup.presidents.push({ name: 'ひと', color: 'green' });
    const state = startGame(board, setup, mulberry32, 7);
    const levelOf = (name: string) => state.presidents.find((p) => p.name === name)!.cpu;
    expect([levelOf('CPU1'), levelOf('CPU2'), levelOf('ひと')]).toEqual(['weak', 'strong', null]);
  });
});

describe('CPU だけのゲーム', () => {
  const bundled = loadBundledBoard();

  it.each([1, 2, 3, 4, 5])('乱数の種 %i で、3年分を最後まで進められ、不正なコマンドを出さない', (seed) => {
    let state = startGame(bundled, cpuSetup('weak', 'normal', 'strong', 'normal'), mulberry32, seed);
    const seen = new Set<Command['type']>();
    let months = 0;
    for (let count = 0; !isOver(state); count++) {
      if (count > 200_000) throw new Error('ゲームが終わらない');
      const command = chooseCommand(bundled, state);
      const result = applyCommand(bundled, state, command, mulberry32);
      expect(result.events.filter((event) => event.type === 'commandRejected')).toEqual([]);
      months += result.events.filter((event) => event.type === 'monthStarted').length;
      seen.add(command.type);
      state = result.state;
    }
    expect(months).toBe(3 * 12 - 1);
    // 人間と同じコマンドで、移動と物件の購入までひととおり行っている。
    expect([...seen]).toEqual(
      expect.arrayContaining(['rollDice', 'step', 'confirmMove', 'buyProperties', 'finishBuying']),
    );
    // 同梱の盤面にはカードマスがあるので、手に入れたカードも使っている。
    expect(seen).toContain('useCard');
    expect(Object.keys(state.owners).length).toBeGreaterThan(0);
  });

  it('同じ乱数の種なら、同じ結果になる', () => {
    const run = (): GameState => {
      let state = startGame(bundled, cpuSetup('weak', 'strong'), mulberry32, 42);
      while (!isOver(state)) {
        state = applyCommand(bundled, state, chooseCommand(bundled, state), mulberry32).state;
      }
      return state;
    };
    expect(run()).toEqual(run());
  });
});
