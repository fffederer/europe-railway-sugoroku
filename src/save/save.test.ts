import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { chooseCommand } from '../cpu/cpu';
import {
  applyCommand,
  isOver,
  startGame,
  type GameEvent,
  type GameSetup,
  type GameState,
} from '../engine/engine';
import { mulberry32 } from '../engine/random';
import { board, newGame } from '../engine/testing';
import {
  clearSlot,
  loadSlots,
  SAVE_FORMAT_VERSION,
  saveGame,
  SLOT_COUNT,
  type SaveStorage,
} from './save';

/** メモリの上の保存領域。 */
function memoryStorage(): SaveStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

describe('保存枠', () => {
  it('保存枠は3つあり、何も保存していなければ、どれも空', () => {
    expect(SLOT_COUNT).toBe(3);
    expect(loadSlots(memoryStorage(), board)).toEqual([
      { kind: 'empty' },
      { kind: 'empty' },
      { kind: 'empty' },
    ]);
  });

  it('枠に保存したゲームは、その枠から読み込める', () => {
    const storage = memoryStorage();
    const state = newGame();
    expect(saveGame(storage, 1, state, 1_700_000_000_000)).toBe(true);
    expect(loadSlots(storage, board)).toEqual([
      { kind: 'empty' },
      { kind: 'saved', state, savedAt: 1_700_000_000_000 },
      { kind: 'empty' },
    ]);
  });
});

describe('盤面の路線を引き直したあとの読み込み', () => {
  it('いまの盤面にないマスにいた社長は、そのマスがあった駅間の始めの駅へ移して読み込む', () => {
    const bundled = loadBundledBoard();
    const storage = memoryStorage();
    const state = startGame(
      bundled,
      { presidents: [{ name: 'あか', color: 'red', cpu: null }, { name: 'あお', color: 'blue', cpu: null }], years: 1 },
      mulberry32,
      1,
    );
    const old = { ...state, presidents: state.presidents.map((p) => ({ ...p, position: 'linz.vienna.9' })) };
    saveGame(storage, 0, old, 1);
    const [slot] = loadSlots(storage, bundled);
    expect(slot?.kind).toBe('saved');
    if (slot?.kind === 'saved') expect(slot.state.presidents[0]!.position).toBe('linz');
  });
});

describe('保存して再開', () => {
  const bundled = loadBundledBoard();
  const cpus: GameSetup = {
    presidents: [
      { name: 'あか', color: 'red', cpu: 'weak' },
      { name: 'あお', color: 'blue', cpu: 'normal' },
      { name: 'みどり', color: 'green', cpu: 'strong' },
    ],
    years: 3,
  };

  /**
   * CPU どうしのゲームを最後まで進める。atMonthEnd は、月が終わるたびに呼ばれ、続きに使う状態を返す。
   */
  const playToEnd = (atMonthEnd: (state: GameState) => GameState) => {
    let state = startGame(bundled, cpus, mulberry32, 7);
    const events: GameEvent[] = [];
    let months = 0;
    while (!isOver(state)) {
      const result = applyCommand(bundled, state, chooseCommand(bundled, state), mulberry32);
      events.push(...result.events);
      state = result.state;
      if (result.events.some((event) => event.type === 'monthStarted')) {
        months += 1;
        state = atMonthEnd(state);
      }
    }
    return { state, events, months };
  };

  it('毎月の終わりに保存して読み込み直しながら続けた結果は、保存せずに続けた結果と一致する', () => {
    const storage = memoryStorage();
    const resumed = playToEnd((state) => {
      expect(saveGame(storage, 0, state, 0)).toBe(true);
      const slot = loadSlots(storage, bundled)[0]!;
      if (slot.kind !== 'saved') throw new Error(`読み込めない: ${JSON.stringify(slot)}`);
      // 読み込んだ状態は、保存した状態とは別の値(保存領域の文字列から作り直したもの)。
      expect(slot.state).not.toBe(state);
      return slot.state;
    });
    const straight = playToEnd((state) => state);
    expect(resumed.months).toBe(3 * 12 - 1);
    expect(resumed.state).toEqual(straight.state);
    expect(resumed.events).toEqual(straight.events);
  }, 60_000);

  it('終わったゲームも、保存して読み込める', () => {
    const storage = memoryStorage();
    const { state } = playToEnd((s) => s);
    saveGame(storage, 2, state, 5);
    expect(loadSlots(storage, bundled)[2]).toEqual({ kind: 'saved', state, savedAt: 5 });
  }, 60_000);
});

describe('保存データの形式', () => {
  const KEY = 'europe-railway-sugoroku/save/';

  /** 枠 1 に保存したデータを書き換えてから、すべての枠を読み込む。枠 0 と 2 にも保存してある。 */
  const loadAfter = (rewrite: (text: string) => string) => {
    const storage = memoryStorage();
    const state = newGame();
    for (let slot = 0; slot < SLOT_COUNT; slot++) saveGame(storage, slot, state, slot);
    storage.items.set(`${KEY}1`, rewrite(storage.items.get(`${KEY}1`)!));
    return { slots: loadSlots(storage, board), state };
  };
  /** 保存データのゲーム状態の一部を書き換える。 */
  const withState =
    (change: (state: Record<string, any>) => void) =>
    (text: string): string => {
      const data = JSON.parse(text);
      change(data.state);
      return JSON.stringify(data);
    };

  it('保存データは、形式の版番号を持つ', () => {
    const storage = memoryStorage();
    saveGame(storage, 0, newGame(), 0);
    expect(JSON.parse(storage.items.get(`${KEY}0`)!).version).toBe(SAVE_FORMAT_VERSION);
  });

  it('壊れていて読めない枠だけがエラーになり、ほかの枠は読み込める', () => {
    const { slots, state } = loadAfter((text) => text.slice(0, text.length / 2));
    expect(slots).toEqual([
      { kind: 'saved', state, savedAt: 0 },
      { kind: 'broken', problem: 'corrupted' },
      { kind: 'saved', state, savedAt: 2 },
    ]);
  });

  it('古い版(訪れた駅とクイズの記録がない版1)の形式で保存されたデータも、読めない版としてエラーになる', () => {
    const { slots } = loadAfter((text) => JSON.stringify({ ...JSON.parse(text), version: 1 }));
    expect(slots[1]).toEqual({ kind: 'broken', problem: 'unsupportedVersion' });
  });

  it.each([2, 3, 4])(
    '格子の盤面に切り替える前の古い盤面の版%iで保存されたデータは、盤面が新しくなったため再開できない枠として示し、捨てる',
    (version) => {
      const storage = memoryStorage();
      const state = newGame();
      for (let slot = 0; slot < SLOT_COUNT; slot++) saveGame(storage, slot, state, slot);
      storage.items.set(`${KEY}1`, JSON.stringify({ ...JSON.parse(storage.items.get(`${KEY}1`)!), version }));
      expect(loadSlots(storage, board)).toEqual([
        { kind: 'saved', state, savedAt: 0 },
        { kind: 'discarded' },
        { kind: 'saved', state, savedAt: 2 },
      ]);
      // 捨てたので、次に開いたときは空の枠になる。
      expect(storage.items.has(`${KEY}1`)).toBe(false);
      expect(loadSlots(storage, board)[1]).toEqual({ kind: 'empty' });
    },
  );

  it('連続到着の記録も保存して読み込める', () => {
    const storage = memoryStorage();
    const state: GameState = { ...newGame(), arrivalStreak: { president: 1, count: 3 } };
    saveGame(storage, 0, state, 0);
    expect(loadSlots(storage, board)[0]).toEqual({ kind: 'saved', state, savedAt: 0 });
  });

  it('通れない区間も保存して読み込める', () => {
    const storage = memoryStorage();
    const state: GameState = { ...newGame(), closedSections: [{ from: 'B', to: 'C' }] };
    saveGame(storage, 0, state, 0);
    expect(loadSlots(storage, board)[0]).toEqual({ kind: 'saved', state, savedAt: 0 });
  });

  it('新しい版の形式で保存されたデータは、読めない版としてエラーになる', () => {
    const { slots } = loadAfter((text) =>
      JSON.stringify({ ...JSON.parse(text), version: SAVE_FORMAT_VERSION + 1 }),
    );
    expect(slots[1]).toEqual({ kind: 'broken', problem: 'unsupportedVersion' });
  });

  it.each<[string, (text: string) => string]>([
    ['JSON だが、保存データの形をしていない', () => '[1, 2, 3]'],
    ['null', () => 'null'],
    ['版番号がない', (text) => JSON.stringify({ ...JSON.parse(text), version: undefined })],
    ['保存した時刻がない', (text) => JSON.stringify({ ...JSON.parse(text), savedAt: undefined })],
    ['ゲーム状態がない', (text) => JSON.stringify({ ...JSON.parse(text), state: undefined })],
    ['乱数源の状態がない', withState((s) => delete s.rngState)],
    ['社長がいない', withState((s) => (s.presidents = []))],
    ['社長の所持金が数でない', withState((s) => (s.presidents[0].money = '1000'))],
    ['社長の色が決まった色でない', withState((s) => (s.presidents[0].color = 'pink'))],
    ['社長が盤面にないマスにいる', withState((s) => (s.presidents[1].position = 'nowhere'))],
    ['手札に盤面にないカードがある', withState((s) => (s.presidents[0].hand = [{ card: 'x', remainingUses: 1 }]))],
    ['同じ色の社長がいる', withState((s) => (s.presidents[1].color = s.presidents[0].color))],
    ['手札が配列でない', withState((s) => (s.presidents[0].hand = null))],
    ['番の社長がいない', withState((s) => (s.currentIndex = 2))],
    ['番の途中の状態', withState((s) => (s.turn = { phase: 'moving' }))],
    ['目的地が盤面にない駅', withState((s) => (s.destination = 'nowhere'))],
    ['盤面にない物件に持ち主がいる', withState((s) => (s.owners = { ghost: 0 }))],
    ['物件の持ち主の表がない', withState((s) => (s.owners = null))],
    ['コボルトがいない社長に付いている', withState((s) => (s.kobold = 5))],
    ['終わった月が年数を超えている', withState((s) => (s.elapsedMonths = s.years * 12))],
    ['年数が整数でない', withState((s) => (s.years = 2.5))],
    ['クイズの設定がない', withState((s) => delete s.quiz)],
    ['訪れた駅の記録がない', withState((s) => delete s.presidents[0].visited)],
    ['訪れた駅に盤面にない駅がある', withState((s) => (s.presidents[0].visited = ['nowhere']))],
    ['訪れた駅が重なっている', withState((s) => (s.presidents[0].visited = ['B', 'B']))],
    ['正解の数が出題の数より多い', withState((s) => (s.presidents[0].quizzesCorrect = 1))],
    ['出題の数が整数でない', withState((s) => (s.presidents[0].quizzesAsked = 0.5))],
    ['通れない区間の記録がない', withState((s) => delete s.closedSections)],
    ['通れない区間が盤面にない区間', withState((s) => (s.closedSections = [{ from: 'A', to: 'D' }]))],
    ['連続到着の記録がない', withState((s) => delete s.arrivalStreak)],
    ['連続到着がいない社長のもの', withState((s) => (s.arrivalStreak = { president: 5, count: 2 }))],
    ['連続到着の回数が 0', withState((s) => (s.arrivalStreak = { president: 0, count: 0 }))],
  ])('形式の合わないデータ(%s)は、壊れているとしてエラーになる', (_name, rewrite) => {
    const { slots, state } = loadAfter(rewrite);
    expect(slots[1]).toEqual({ kind: 'broken', problem: 'corrupted' });
    expect(slots[0]).toEqual({ kind: 'saved', state, savedAt: 0 });
  });

  it('壊れた枠を消すと空になり、ほかの枠は残る', () => {
    const storage = memoryStorage();
    const state = newGame();
    saveGame(storage, 0, state, 0);
    storage.items.set(`${KEY}1`, '{');
    clearSlot(storage, 1);
    expect(loadSlots(storage, board)).toEqual([
      { kind: 'saved', state, savedAt: 0 },
      { kind: 'empty' },
      { kind: 'empty' },
    ]);
  });
});

describe('保存領域が使えないとき', () => {
  const unusable: SaveStorage = {
    getItem: () => {
      throw new Error('使えない');
    },
    setItem: () => {
      throw new Error('いっぱい');
    },
    removeItem: () => {
      throw new Error('使えない');
    },
  };

  it('保存できなかったことが分かる', () => {
    expect(saveGame(unusable, 0, newGame(), 0)).toBe(false);
  });

  it('どの枠も空として扱う', () => {
    expect(loadSlots(unusable, board)).toEqual([{ kind: 'empty' }, { kind: 'empty' }, { kind: 'empty' }]);
    expect(() => clearSlot(unusable, 0)).not.toThrow();
  });
});

describe('カード売り場の品ぞろえの記録', () => {
  const bundled = loadBundledBoard();
  const state = startGame(
    bundled,
    { presidents: [{ name: 'あか', color: 'red', cpu: null }, { name: 'あお', color: 'blue', cpu: null }], years: 1 },
    mulberry32,
    1,
  );
  const reload = (change: (data: { version: number; state: Record<string, unknown> }) => void) => {
    const storage = memoryStorage();
    saveGame(storage, 0, state, 1);
    const [key, text] = [...storage.items][0]!;
    const data = JSON.parse(text);
    change(data);
    storage.items.set(key, JSON.stringify(data));
    const [slot] = loadSlots(storage, bundled);
    if (slot?.kind !== 'saved') throw new Error(`読み込めない: ${slot?.kind}`);
    return slot.state;
  };

  it('記録のない版5のデータは、今月分を抽選して再開できる。ほかの記録は変わらない', () => {
    const loaded = reload((data) => {
      data.version = 5;
      delete data.state.shopLineups;
    });
    expect(Object.keys(loaded.shopLineups).sort()).toEqual(Object.keys(state.shopLineups).sort());
    for (const lineup of Object.values(loaded.shopLineups)) expect(new Set(lineup).size).toBe(4);
    expect({ ...loaded, shopLineups: null, rngState: 0 }).toEqual({ ...state, shopLineups: null, rngState: 0 });
  });

  it('なくなったカードが並んでいるデータも、抽選し直して再開できる', () => {
    const shop = Object.keys(state.shopLineups)[0]!;
    const loaded = reload((data) => {
      (data.state.shopLineups as Record<string, string[]>)[shop] = ['no-such-card'];
    });
    expect(loaded.shopLineups[shop]).toHaveLength(4);
  });
});
