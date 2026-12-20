import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  availableSteps,
  calendar,
  checkSetup,
  currentPresident,
  isOver,
  startGame,
  withYears,
  yearsRange,
  type GameEvent,
  type GameSetup,
  type GameState,
} from './engine';
import { mulberry32 } from './random';
import { board, confirm, diceSequence, newGame, play, roll, twoPresidents } from './testing';

const threePresidents: GameSetup = {
  presidents: [
    { name: 'あか', color: 'red' },
    { name: 'あお', color: 'blue' },
    { name: 'みどり', color: 'green' },
  ],
  years: 5,
};

describe('ゲームの開始', () => {
  it('全社長が開始駅に、所持金1000万円で配置される', () => {
    const state = startGame(board, threePresidents, mulberry32, 1);
    expect(state.presidents).toHaveLength(3);
    for (const president of state.presidents) {
      expect(president.position).toBe('A');
      expect(president.money).toBe(10_000_000);
    }
  });

  it('設定した名前と色の社長がそろっている', () => {
    const state = startGame(board, threePresidents, mulberry32, 1);
    const sorted = state.presidents
      .map(({ name, color }) => ({ name, color }))
      .sort((x, y) => x.name.localeCompare(y.name));
    expect(sorted).toEqual(
      [...threePresidents.presidents].sort((x, y) => x.name.localeCompare(y.name)),
    );
  });
});

describe('設定の検証', () => {
  const withCount = (count: number): GameSetup => ({
    presidents: (['red', 'blue', 'green', 'orange', 'purple'] as const)
      .slice(0, count)
      .map((color) => ({ name: color, color })),
    years: 5,
  });

  it('社長2〜4人、1〜99年の設定は問題なし', () => {
    for (const count of [2, 3, 4]) expect(checkSetup(withCount(count))).toEqual([]);
    for (const years of [1, 99]) expect(checkSetup({ ...twoPresidents, years })).toEqual([]);
  });

  it('社長が1人、または5人の設定は受け付けない', () => {
    expect(checkSetup(withCount(1))).toEqual(['presidentCount']);
    expect(checkSetup(withCount(5))).toEqual(['presidentCount']);
  });

  it('年数が1〜99の整数でない設定は受け付けない', () => {
    for (const years of [0, 100, 2.5, Number.NaN]) {
      expect(checkSetup({ ...twoPresidents, years })).toEqual(['years']);
    }
  });

  it('名前が空の社長がいる設定は受け付けない', () => {
    const setup: GameSetup = {
      ...twoPresidents,
      presidents: [
        { name: '  ', color: 'red' },
        { name: 'あお', color: 'blue' },
      ],
    };
    expect(checkSetup(setup)).toEqual(['nameMissing']);
  });

  it('同じ色の社長がいる設定は受け付けない', () => {
    const setup: GameSetup = {
      ...twoPresidents,
      presidents: [
        { name: 'あか', color: 'red' },
        { name: 'あお', color: 'red' },
      ],
    };
    expect(checkSetup(setup)).toEqual(['colorDuplicated']);
  });

  it('問題のある設定ではゲームを始められない', () => {
    expect(() => startGame(board, withCount(1), mulberry32, 0)).toThrow();
  });
});

/** いまの番の社長が、出目1で隣のマスへ進んで止まる。 */
function takeTurn(from: GameState): { state: GameState; events: GameEvent[] } {
  const rolled = play(diceSequence(1), [roll], from);
  const to = availableSteps(board, rolled.state)[0]!.to;
  const moved = play(diceSequence(1), [{ type: 'step', to }, confirm], rolled.state);
  return { state: moved.state, events: [...rolled.events, ...moved.events] };
}

/** 番を turns 回進める。 */
function takeTurns(from: GameState, turns: number): { state: GameState; events: GameEvent[] } {
  let state = from;
  const events: GameEvent[] = [];
  for (let i = 0; i < turns; i++) {
    const result = takeTurn(state);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

describe('行動順', () => {
  it('行動順は開始時に抽選され、誰でも最初の番になりうる', () => {
    const first = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      first.add(currentPresident(startGame(board, threePresidents, mulberry32, seed)).name);
    }
    expect([...first].sort()).toEqual(['あお', 'あか', 'みどり']);
  });

  it('同じ乱数の種からは、同じ行動順になる', () => {
    const names = (seed: number) =>
      startGame(board, threePresidents, mulberry32, seed).presidents.map((p) => p.name);
    expect(names(7)).toEqual(names(7));
  });

  it('移動を確定すると、次の社長の番になる', () => {
    const start = newGame(threePresidents);
    const { state } = takeTurn(start);
    expect(currentPresident(state).name).toBe(start.presidents[1]!.name);
  });

  it('番が移るたびに、次の番の社長が出来事として返る', () => {
    const { events } = takeTurns(newGame(threePresidents), 3);
    const started = events.flatMap((e) => (e.type === 'turnStarted' ? [e.president] : []));
    expect(started).toEqual([1, 2, 0]);
  });

  it('行動順は何か月たっても変わらない', () => {
    const start = newGame(threePresidents);
    const { state, events } = takeTurns(start, 9);
    const acted = events.flatMap((e) => (e.type === 'moveConfirmed' ? [e.president] : []));
    expect(acted).toEqual([0, 1, 2, 0, 1, 2, 0, 1, 2]);
    expect(state.presidents.map((p) => p.name)).toEqual(start.presidents.map((p) => p.name));
  });

  it('社長はそれぞれ自分のいるマスから動き、ほかの社長の位置は変わらない', () => {
    const { state } = play(diceSequence(2), [
      roll,
      { type: 'step', to: 'B' },
      { type: 'step', to: 'C' },
      confirm,
    ]);
    expect(state.presidents.map((p) => p.position)).toEqual(['C', 'A']);
  });
});

describe('月の進行', () => {
  it('ゲームは1年目の4月に始まる', () => {
    expect(calendar(newGame())).toEqual({ year: 1, month: 4 });
  });

  it('全社長が1回ずつ行動するまで、月は進まない', () => {
    const { state, events } = takeTurns(newGame(threePresidents), 2);
    expect(calendar(state)).toEqual({ year: 1, month: 4 });
    expect(events.some((e) => e.type === 'monthStarted')).toBe(false);
  });

  it('全社長が1回ずつ行動すると、1か月進む', () => {
    const { state, events } = takeTurns(newGame(threePresidents), 3);
    expect(calendar(state)).toEqual({ year: 1, month: 5 });
    expect(events.slice(-2)).toEqual([
      { type: 'monthStarted', year: 1, month: 5 },
      { type: 'turnStarted', president: 0 },
    ]);
  });

  it('12月の次は、同じ年の1月になる', () => {
    const { state } = takeTurns(newGame(), 2 * 9);
    expect(calendar(state)).toEqual({ year: 1, month: 1 });
  });

  it('3月が終わると、次の年の4月になる', () => {
    const march = takeTurns(newGame(), 2 * 11).state;
    expect(calendar(march)).toEqual({ year: 1, month: 3 });
    const { state, events } = takeTurns(march, 2);
    expect(calendar(state)).toEqual({ year: 2, month: 4 });
    expect(events.at(-2)).toEqual({ type: 'monthStarted', year: 2, month: 4 });
  });
});

describe('ゲームの終了', () => {
  const oneYear: GameSetup = { ...twoPresidents, years: 1 };

  it('設定した年数の3月に全社長が行動し終えると、ゲームが終わる', () => {
    const lastTurn = takeTurns(newGame(oneYear), 2 * 12 - 1).state;
    expect(isOver(lastTurn)).toBe(false);
    expect(calendar(lastTurn)).toEqual({ year: 1, month: 3 });
    const { state, events } = takeTurn(lastTurn);
    expect(isOver(state)).toBe(true);
    expect(events.at(-1)).toEqual({ type: 'gameEnded' });
    expect(events.some((e) => e.type === 'monthStarted' || e.type === 'turnStarted')).toBe(false);
  });

  it('終わったあとも、暦は最後の年の3月のまま', () => {
    const { state } = takeTurns(newGame(oneYear), 2 * 12);
    expect(calendar(state)).toEqual({ year: 1, month: 3 });
  });

  it('年数が残っていれば、3月が終わってもゲームは続く', () => {
    const { state } = takeTurns(newGame({ ...twoPresidents, years: 2 }), 2 * 12);
    expect(isOver(state)).toBe(false);
  });

  it('終わったゲームでは、どのコマンドも受け付けない', () => {
    const over = takeTurns(newGame(oneYear), 2 * 12).state;
    for (const command of [roll, { type: 'step', to: 'B' } as const, confirm]) {
      const result = applyCommand(board, over, command, diceSequence(1));
      expect(result.events).toEqual([{ type: 'commandRejected', reason: 'gameOver' }]);
      expect(result.state).toEqual(over);
    }
  });
});

describe('遊ぶ年数の変更', () => {
  const twoYears: GameSetup = { ...twoPresidents, years: 2 };

  it('いまいる年から99年までの範囲で変えられる', () => {
    const secondYear = takeTurns(newGame(twoYears), 2 * 12).state;
    expect(calendar(secondYear).year).toBe(2);
    expect(yearsRange(secondYear)).toEqual({ min: 2, max: 99 });
    expect(withYears(secondYear, 10)?.years).toBe(10);
    expect(withYears(secondYear, 2)?.years).toBe(2);
    expect(withYears(secondYear, 1)).toBeNull();
    expect(withYears(secondYear, 100)).toBeNull();
    expect(withYears(secondYear, 2.5)).toBeNull();
  });

  it('延ばすと、もとの最後の3月が終わってもゲームが続く', () => {
    const extended = withYears(newGame({ ...twoPresidents, years: 1 }), 2)!;
    expect(isOver(takeTurns(extended, 2 * 12).state)).toBe(false);
  });

  it('いまいる年まで短くすると、その年の3月の終わりにゲームが終わる', () => {
    const secondYear = takeTurns(newGame({ ...twoPresidents, years: 5 }), 2 * 12).state;
    const shortened = withYears(secondYear, 2)!;
    expect(isOver(takeTurns(shortened, 2 * 12 - 1).state)).toBe(false);
    expect(isOver(takeTurns(shortened, 2 * 12).state)).toBe(true);
  });

  it('終わったゲームでは変えられない', () => {
    const over = takeTurns(newGame({ ...twoPresidents, years: 1 }), 2 * 12).state;
    expect(yearsRange(over)).toBeNull();
    expect(withYears(over, 5)).toBeNull();
  });
});
