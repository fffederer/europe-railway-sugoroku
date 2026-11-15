import { describe, expect, it } from 'vitest';
import { availableSteps, remainingSteps, type AvailableStep, type GameState } from './engine';
import { board, confirm, diceSequence, newGame, play, roll, step } from './testing';

/** もう1人の社長が、出目1で開始駅 A から B へ進んで止まる。 */
const otherPresidentsTurn = [roll, step('B'), confirm];

describe('サイコロ', () => {
  it('サイコロを振ると出目が出来事として返り、出目の数だけ歩数が残る', () => {
    const { state, events } = play(diceSequence(4), [roll]);
    expect(events).toEqual([{ type: 'diceRolled', value: 4, faces: [4] }]);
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
  it('歩数が残っていても、行き止まりから戻る操作はやり直しになる', () => {
    const { events } = play(diceSequence(5), [...toDeadEnd, step('C')]);
    expect(events.at(-1)).toEqual({ type: 'stepUndone', from: 'D', to: 'C', remaining: 3 });
  });

  it('行き止まりに入って戻ることを繰り返しても、出目は消費されない', () => {
    const { state } = play(diceSequence(5), [...toDeadEnd, step('C'), step('D'), step('C')]);
    expect(remainingSteps(state)).toBe(3);
  });

  it('歩数が残ったまま行き止まりに止まることはできない', () => {
    const { events } = play(diceSequence(5), [...toDeadEnd, confirm]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'stepsRemaining' });
  });

  it('行き止まりにぴったり止まった次の番は、折り返して進める', () => {
    const { state, events } = play(diceSequence(3, 1, 2), [
      ...toDeadEnd,
      confirm,
      ...otherPresidentsTurn,
      roll,
      step('C'),
      step('B'),
      confirm,
    ]);
    expect(events.filter((e) => e.type === 'stepped').at(-1)).toEqual({
      type: 'stepped',
      from: 'C',
      to: 'B',
      remaining: 0,
    });
    expect(state.presidents[0]!.position).toBe('B');
  });
});

describe('移動の確定', () => {
  it('歩数を使い切って確定すると、社長の位置がそのマスに更新される', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), step('C'), confirm]);
    expect(events).toContainEqual({ type: 'moveConfirmed', president: 0, from: 'A', to: 'C' });
    expect(state.presidents[0]!.position).toBe('C');
  });

  it('確定するまでは、社長の位置は変わらない', () => {
    const { state } = play(diceSequence(2), [roll, step('B'), step('C')]);
    expect(state.presidents[0]!.position).toBe('A');
  });

  it('歩数が残っている間は確定できない', () => {
    const { state, events } = play(diceSequence(2), [roll, step('B'), confirm]);
    expect(events.at(-1)).toEqual({ type: 'commandRejected', reason: 'stepsRemaining' });
    expect(state.presidents[0]!.position).toBe('A');
  });

  it('サイコロを振る前は確定できない', () => {
    const { events } = play(diceSequence(2), [confirm]);
    expect(events).toEqual([{ type: 'commandRejected', reason: 'notRolled' }]);
  });

  it('確定したあとの次の自分の番は、止まったマスからサイコロを振って進める', () => {
    const { state, events } = play(diceSequence(1, 1, 2), [
      roll,
      step('B'),
      confirm,
      ...otherPresidentsTurn,
      roll,
      step('E'),
      step('F'),
      confirm,
    ]);
    expect(events.filter((e) => e.type === 'diceRolled')).toEqual([
      { type: 'diceRolled', value: 1, faces: [1] },
      { type: 'diceRolled', value: 1, faces: [1] },
      { type: 'diceRolled', value: 2, faces: [2] },
    ]);
    expect(state.presidents[0]!.position).toBe('F');
  });

  it('次の番の最初の1歩は、来た方向へも進める', () => {
    const { events } = play(diceSequence(1), [
      roll,
      step('B'),
      confirm,
      ...otherPresidentsTurn,
      roll,
      step('A'),
    ]);
    expect(events.at(-1)).toEqual({ type: 'stepped', from: 'B', to: 'A', remaining: 0 });
  });

  it('状態を保存して読み直しても、続きは同じ結果になる', () => {
    const random = diceSequence(1, 5, 3);
    const midway = play(random, [roll, step('B'), confirm]).state;
    const restored = JSON.parse(JSON.stringify(midway)) as GameState;
    const rest = [roll, step('B'), step('C'), step('D'), confirm, roll];
    expect(play(random, rest, restored)).toEqual(play(random, rest, midway));
  });
});

describe('動けるマスの問い合わせ', () => {
  const sorted = (steps: AvailableStep[]) => [...steps].sort((x, y) => x.to.localeCompare(y.to));

  it('サイコロを振る前は、動けるマスがない', () => {
    expect(availableSteps(board, newGame())).toEqual([]);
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

  it('行き止まりでは、歩数が残っていても、やり直しだけが残る', () => {
    const { state } = play(diceSequence(4), [roll, step('B'), step('C'), step('D')]);
    expect(availableSteps(board, state)).toEqual([{ to: 'C', effect: 'undo' }]);
  });
});
