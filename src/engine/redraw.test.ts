import { describe, expect, it } from 'vitest';
import { loadBundledBoard } from '../board/bundled';
import { chooseCommand } from '../cpu/cpu';
import { applyCommand, shortestSteps, startGame, type GameEvent, type GameState } from './engine';
import { mulberry32 } from './random';
import { applyRecorded, redrawn, stirred } from './redraw';
import { board, diceSequence, newGame, play, roll, step } from './testing';

const bundled = loadBundledBoard();
const started = (): GameState =>
  startGame(
    bundled,
    {
      presidents: (['red', 'blue', 'green'] as const).map((color) => ({ name: color, color, cpu: 'strong' as const })),
      years: 3,
    },
    mulberry32,
    5,
  );

describe('操作した時刻での引き直し', () => {
  it('時刻が違えば、同じ状態からでも出目が変わる。目はかたよらない', () => {
    const counts = new Map<number, number>();
    const state = started();
    for (let time = 0; time < 6000; time++) {
      const { events } = applyCommand(bundled, { ...state, rngState: stirred(state.rngState, time) }, roll, mulberry32);
      const rolled = events.find((event) => event.type === 'diceRolled');
      if (rolled?.type === 'diceRolled') counts.set(rolled.value, (counts.get(rolled.value) ?? 0) + 1);
    }
    expect([...counts.keys()].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    for (const count of counts.values()) expect(Math.abs(count - 1000)).toBeLessThan(150);
  });

  it('引き直しても、先に見せた出来事は変わらず、目的地・金額・カードだけが変わる', () => {
    const targets: Record<string, (event: GameEvent) => boolean> = {
      destination: (event) => event.type === 'destinationChosen',
      amount: (event) => event.type === 'moneyChanged' && (event.cause === 'plusSquare' || event.cause === 'minusSquare'),
      card: (event) => event.type === 'cardGained',
    };
    const seen = new Set<string>();
    let state = started();
    for (let i = 0; i < 1500 && state.turn.phase !== 'gameOver' && seen.size < 3; i++) {
      const command = chooseCommand(bundled, state);
      const outcome = applyRecorded(bundled, state, command, mulberry32);
      expect(outcome.result).toEqual(applyCommand(bundled, state, command, mulberry32));
      for (const [name, isTarget] of Object.entries(targets)) {
        const { events } = outcome.result;
        const at = events.findLastIndex(isTarget);
        if (at < 0 || seen.has(name)) continue;
        const found = new Set<string>();
        for (let seed = 0; seed < 30; seed++) {
          const next = redrawn(bundled, state, command, outcome, isTarget, mulberry32, stirred(seed, 77)).result.events;
          const nextAt = next.findLastIndex(isTarget);
          expect(next.slice(0, nextAt)).toEqual(events.slice(0, at));
          found.add(JSON.stringify(next[nextAt]));
        }
        expect(found.size, name).toBeGreaterThan(2);
        seen.add(name);
      }
      state = outcome.result.state;
    }
    expect([...seen].sort()).toEqual(['amount', 'card', 'destination']);
  });
});

describe('目的地への最短の方向', () => {
  const heading = (destination: string): GameState => ({ ...newGame(), destination });

  it('移動中に、最短の経路にある次のマスを返す。同じ長さなら、すべて返す', () => {
    // A から B へ1歩進んだところ。E と F は環状で、どちらからも D へは行けない。
    const at = (destination: string) =>
      play(diceSequence(4), [roll, step('B')], heading(destination), board).state;
    expect(shortestSteps(board, at('D'))).toEqual(['C']);
    expect(shortestSteps(board, at('E'))).toEqual(['E']);
    // 戻るほうが近ければ、戻る側を返す。
    expect(shortestSteps(board, at('A'))).toEqual(['A']);
  });

  it('振る前と、目的地の上では、何も返さない', () => {
    expect(shortestSteps(board, heading('D'))).toEqual([]);
    expect(shortestSteps(board, play(diceSequence(4), [roll, step('B')], heading('B'), board).state)).toEqual([]);
  });
});
