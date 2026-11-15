import { describe, expect, it } from 'vitest';
import type { Board, Square } from '../board/types';
import {
  applyCommand,
  availableSteps,
  remainingSteps,
  startGame,
  type AvailableStep,
  type Command,
  type GameEvent,
  type GameState,
} from './engine';
import type { RandomSource } from './random';

/**
 * テスト用の盤面。
 *
 *   A - B - C - D        D は行き止まり
 *       B - E - F - B    B・E・F は環状
 */
const station = (id: string): Square => ({
  id,
  kind: 'station',
  lat: 0,
  lon: 0,
  nameKana: id,
  nameEn: id,
});
const board: Board = {
  startStationId: 'A',
  squares: ['A', 'B', 'C', 'D', 'E', 'F'].map(station),
  links: [
    { a: 'A', b: 'B' },
    { a: 'B', b: 'C' },
    { a: 'C', b: 'D' },
    { a: 'B', b: 'E' },
    { a: 'E', b: 'F' },
    { a: 'F', b: 'B' },
  ],
};

/** 決まった出目を順に出す乱数源。状態は「次に出す出目の番号」。 */
function diceSequence(...faces: number[]): RandomSource {
  return {
    next(state) {
      const face = faces[state % faces.length]!;
      return { value: (face - 0.5) / 6, state: state + 1 };
    },
  };
}

/** コマンドを順に渡し、最後の状態と、出来事の列をすべてつないだものを返す。 */
function play(random: RandomSource, commands: Command[], from?: GameState) {
  let state = from ?? startGame(board, 0);
  const events: GameEvent[] = [];
  for (const command of commands) {
    const result = applyCommand(board, state, command, random);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

const roll: Command = { type: 'rollDice' };
const step = (to: string): Command => ({ type: 'step', to });

describe('サイコロ', () => {
  it('社長は開始駅から始まる', () => {
    expect(startGame(board, 0).president.position).toBe('A');
  });

  it('サイコロを振ると出目が出来事として返り、出目の数だけ歩数が残る', () => {
    const { state, events } = play(diceSequence(4), [roll]);
    expect(events).toEqual([{ type: 'diceRolled', value: 4 }]);
    expect(remainingSteps(state)).toBe(4);
  });
});

describe('1歩ずつ進む', () => {
  it('隣のマスへ進むと残り歩数が1つ減る', () => {
    const { state, events } = play(diceSequence(3), [roll, step('B')]);
    expect(events.at(-1)).toEqual({ type: 'stepped', from: 'A', to: 'B', remaining: 2 });
    expect(remainingSteps(state)).toBe(2);
  });

  it('分岐では、つながっているどの方向へも進める', () => {
    for (const direction of ['C', 'E', 'F']) {
      const { events } = play(diceSequence(3), [roll, step('B'), step(direction)]);
      expect(events.at(-1)).toEqual({ type: 'stepped', from: 'B', to: direction, remaining: 1 });
    }
  });

  it('路線でつながっていないマスへは進めない', () => {
    const before = play(diceSequence(3), [roll]).state;
    const { state, events } = play(diceSequence(3), [step('C')], before);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notAdjacent' }]);
    expect(state).toEqual(before);
  });

  it('残り歩数が0になったら、それ以上は進めない', () => {
    const { events } = play(diceSequence(1), [roll, step('B'), step('C')]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'noStepsRemaining' });
  });

  it('サイコロを振る前は進めない', () => {
    const { events } = play(diceSequence(1), [step('B')]);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notRolled' }]);
  });

  it('移動の途中でサイコロを振り直すことはできない', () => {
    const { events } = play(diceSequence(3), [roll, roll]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'alreadyRolled' });
  });
});

describe('やり直し', () => {
  it('直前のマスへ戻ると、残り歩数が1つ戻る', () => {
    const { state, events } = play(diceSequence(3), [roll, step('B'), step('A')]);
    expect(events.at(-1)).toEqual({ type: 'stepUndone', from: 'B', to: 'A', remaining: 3 });
    expect(remainingSteps(state)).toBe(3);
  });

  it('往復しても出目は消費されない', () => {
    const { state } = play(diceSequence(2), [
      roll,
      step('B'),
      step('A'),
      step('B'),
      step('A'),
    ]);
    expect(remainingSteps(state)).toBe(2);
  });

  it('残り歩数が0でも、直前のマスへ戻ってやり直せる', () => {
    const { state } = play(diceSequence(2), [roll, step('B'), step('C'), step('B')]);
    expect(remainingSteps(state)).toBe(1);
  });

  it('やり直したあとは、別の方向へ進み直せる', () => {
    const { events } = play(diceSequence(2), [roll, step('B'), step('C'), step('B'), step('E')]);
    expect(events.at(-1)).toEqual({ type: 'stepped', from: 'B', to: 'E', remaining: 0 });
  });

  it('1歩も進んでいないときは、取り消すものがない', () => {
    const { events } = play(diceSequence(2), [roll, { type: 'undoStep' }]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'nothingToUndo' });
  });
});

describe('環状の路線', () => {
  it('環状の路線を1周して出目を消費できる', () => {
    const { state, events } = play(diceSequence(4), [
      roll,
      step('B'),
      step('E'),
      step('F'),
      step('B'),
    ]);
    expect(events.at(-1)).toEqual({ type: 'stepped', from: 'F', to: 'B', remaining: 0 });
    expect(remainingSteps(state)).toBe(0);
  });
});

describe('行き止まり', () => {
  const toDeadEnd = [roll, step('B'), step('C'), step('D')];

  it('行き止まりでは折り返して進める', () => {
    const { events } = play(diceSequence(5), [...toDeadEnd, step('C'), step('B')]);
    expect(events.slice(-2)).toEqual([
      { type: 'stepped', from: 'D', to: 'C', remaining: 1 },
      { type: 'stepped', from: 'C', to: 'B', remaining: 0 },
    ]);
  });

  it('折り返した1歩も、直前のマスへ戻ると取り消せる', () => {
    const { events } = play(diceSequence(5), [...toDeadEnd, step('C'), step('D')]);
    expect(events.at(-1)).toEqual({ type: 'stepUndone', from: 'C', to: 'D', remaining: 2 });
  });

  it('行き止まりに入った1歩は、取り消しのコマンドでやり直せる', () => {
    const { events } = play(diceSequence(5), [...toDeadEnd, { type: 'undoStep' }]);
    expect(events.at(-1)).toEqual({ type: 'stepUndone', from: 'D', to: 'C', remaining: 3 });
  });

  it('行き止まりでちょうど歩数を使い切ったときは、戻る操作はやり直しになる', () => {
    const { events } = play(diceSequence(3), [...toDeadEnd, step('C')]);
    expect(events.at(-1)).toEqual({ type: 'stepUndone', from: 'D', to: 'C', remaining: 1 });
  });
});

describe('移動の確定', () => {
  const confirm: Command = { type: 'confirmMove' };

  it('歩数を使い切って確定すると、社長の位置がそのマスに更新される', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), step('C'), confirm]);
    expect(events.at(-1)).toEqual({ type: 'moveConfirmed', from: 'A', to: 'C' });
    expect(state.president.position).toBe('C');
  });

  it('確定するまでは、社長の位置は変わらない', () => {
    const { state } = play(diceSequence(2), [roll, step('B'), step('C')]);
    expect(state.president.position).toBe('A');
  });

  it('歩数が残っている間は確定できない', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), confirm]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'stepsRemaining' });
    expect(state.president.position).toBe('A');
  });

  it('サイコロを振る前は確定できない', () => {
    const { events } = play(diceSequence(2), [confirm]);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notRolled' }]);
  });

  it('確定したあとは、止まったマスから次のサイコロを振って進める', () => {
    const { state, events } = play(diceSequence(1, 2), [
      roll,
      step('B'),
      confirm,
      roll,
      step('E'),
      step('F'),
      confirm,
    ]);
    expect(events.filter((e) => e.type === 'diceRolled')).toEqual([
      { type: 'diceRolled', value: 1 },
      { type: 'diceRolled', value: 2 },
    ]);
    expect(state.president.position).toBe('F');
  });

  it('次の番の最初の1歩は、来た方向へも進める', () => {
    const { events } = play(diceSequence(1, 1), [roll, step('B'), confirm, roll, step('A')]);
    expect(events.at(-1)).toEqual({ type: 'stepped', from: 'B', to: 'A', remaining: 0 });
  });

  it('状態を保存して読み直しても、続きは同じ結果になる', () => {
    const random = diceSequence(1, 5, 3);
    const midway = play(random, [roll, step('B'), confirm]).state;
    const restored = JSON.parse(JSON.stringify(midway)) as GameState;
    const rest = [roll, step('C'), step('D')];
    expect(play(random, rest, restored)).toEqual(play(random, rest, midway));
  });
});

describe('動けるマスの問い合わせ', () => {
  const sorted = (steps: AvailableStep[]) => [...steps].sort((x, y) => x.to.localeCompare(y.to));

  it('サイコロを振る前は、動けるマスがない', () => {
    expect(availableSteps(board, startGame(board, 0))).toEqual([]);
  });

  it('分岐では、進める方向と、やり直しになる直前のマスが分かる', () => {
    const { state } = play(diceSequence(3), [roll, step('B')]);
    expect(sorted(availableSteps(board, state))).toEqual([
      { to: 'A', effect: 'undo' },
      { to: 'C', effect: 'advance' },
      { to: 'E', effect: 'advance' },
      { to: 'F', effect: 'advance' },
    ]);
  });

  it('歩数を使い切ると、やり直しだけが残る', () => {
    const { state } = play(diceSequence(1), [roll, step('B')]);
    expect(availableSteps(board, state)).toEqual([{ to: 'A', effect: 'undo' }]);
  });

  it('行き止まりで歩数が残っていれば、戻る方向は折り返して進む1歩になる', () => {
    const { state } = play(diceSequence(4), [roll, step('B'), step('C'), step('D')]);
    expect(availableSteps(board, state)).toEqual([{ to: 'C', effect: 'advance' }]);
  });
});
