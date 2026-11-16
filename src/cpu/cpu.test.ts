import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { monthly, noMischief } from '../board/testing';
import type { Board, Property } from '../board/types';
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

/** 手元に何も残さず、寄り道もしない CPU。 */
const plain: CpuSettings = { reserve: 0, detour: 0, quizAccuracy: 0 };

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

describe('CPU の強さ', () => {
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
