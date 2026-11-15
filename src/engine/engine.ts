import { neighborsOf, type Board, type SquareId } from '../board/types';
import type { RandomSource } from './random';

/** ゲーム状態。丸ごとシリアライズできる値で、乱数源の状態も含む。 */
export type GameState = {
  rngState: number;
  president: { position: SquareId };
  turn: Turn;
};

/** path は今回の移動で通ったマスの列。先頭は移動を始めたマス、末尾が今いるマス。 */
export type MovingTurn = { phase: 'moving'; roll: number; path: SquareId[] };

export type Turn = { phase: 'awaitingRoll' } | MovingTurn;

export type Command =
  | { type: 'rollDice' }
  /** 隣のマスへ動く。直前のマスへ戻る場合は1歩の取り消しになる(行き止まりの折り返しを除く)。 */
  | { type: 'step'; to: SquareId }
  /** 直前の1歩を取り消す。 */
  | { type: 'undoStep' }
  /** 歩数を使い切ったマスに止まる。 */
  | { type: 'confirmMove' };

export type RejectionReason =
  | 'alreadyRolled'
  | 'notRolled'
  | 'notAdjacent'
  | 'noStepsRemaining'
  | 'nothingToUndo'
  | 'stepsRemaining';

export type GameEvent =
  | { type: 'diceRolled'; value: number }
  | { type: 'stepped'; from: SquareId; to: SquareId; remaining: number }
  | { type: 'stepUndone'; from: SquareId; to: SquareId; remaining: number }
  | { type: 'moveConfirmed'; from: SquareId; to: SquareId }
  | { type: 'commandRejected'; reason: RejectionReason };

export type Result = { state: GameState; events: GameEvent[] };

/** 社長が開始駅にいる、最初の状態を作る。 */
export function startGame(board: Board, rngState: number): GameState {
  return {
    rngState,
    president: { position: board.startStationId },
    turn: { phase: 'awaitingRoll' },
  };
}

/** 移動中の残り歩数。移動中でなければ 0。 */
export function remainingSteps(state: GameState): number {
  return state.turn.phase === 'moving' ? remainingIn(state.turn) : 0;
}

/** 社長がいまいるマス。移動中は確定前の移動先、それ以外は社長の位置。 */
export function currentSquare(state: GameState): SquareId {
  return state.turn.phase === 'moving' ? headOf(state.turn) : state.president.position;
}

function remainingIn(turn: MovingTurn): number {
  return turn.roll - (turn.path.length - 1);
}

function headOf(turn: MovingTurn): SquareId {
  return turn.path[turn.path.length - 1]!;
}

/** 今いるマスから動けるマスと、そこへ動いたときの扱い(1歩進む / 1歩の取り消し)。 */
export type AvailableStep = { to: SquareId; effect: 'advance' | 'undo' };

export function availableSteps(board: Board, state: GameState): AvailableStep[] {
  const { turn } = state;
  if (turn.phase !== 'moving') return [];
  const steps: AvailableStep[] = [];
  for (const to of neighborsOf(board, headOf(turn))) {
    const effect = classifyStep(board, turn, to);
    if (effect === 'advance' || effect === 'undo') steps.push({ to, effect });
  }
  return steps;
}

/**
 * ゲームエンジンの唯一の入口。
 * 現在の状態・コマンド・乱数源を受け取り、新しい状態と起きた出来事の列を返す。
 * 受け付けられないコマンドは、状態を変えずに commandRejected を返す。
 */
export function applyCommand(
  board: Board,
  state: GameState,
  command: Command,
  random: RandomSource,
): Result {
  switch (command.type) {
    case 'rollDice':
      return rollDice(state, random);
    case 'step':
      return step(board, state, command.to);
    case 'undoStep':
      return undoStep(state);
    case 'confirmMove':
      return confirmMove(state);
  }
}

function rejected(state: GameState, reason: RejectionReason): Result {
  return { state, events: [{ type: 'commandRejected', reason }] };
}

function rollDice(state: GameState, random: RandomSource): Result {
  if (state.turn.phase !== 'awaitingRoll') return rejected(state, 'alreadyRolled');
  const { value, state: rngState } = random.next(state.rngState);
  const face = 1 + Math.floor(value * 6);
  return {
    state: {
      ...state,
      rngState,
      turn: { phase: 'moving', roll: face, path: [state.president.position] },
    },
    events: [{ type: 'diceRolled', value: face }],
  };
}

/**
 * 今いるマスから `to` へ動く操作が、1歩進むことになるか、1歩の取り消しになるか、できないか。
 *
 * 直前のマスへ戻る操作は1歩の取り消し。ただし行き止まりで歩数が残っているときは、
 * 戻る方向しかないので、折り返して1歩進むものとして扱う。
 */
function classifyStep(
  board: Board,
  turn: MovingTurn,
  to: SquareId,
): 'advance' | 'undo' | RejectionReason {
  const previous = turn.path[turn.path.length - 2];
  const remaining = remainingIn(turn);
  const neighbors = neighborsOf(board, headOf(turn));
  if (!neighbors.includes(to)) return 'notAdjacent';
  if (to === previous) {
    const isDeadEnd = neighbors.length === 1;
    return isDeadEnd && remaining > 0 ? 'advance' : 'undo';
  }
  return remaining > 0 ? 'advance' : 'noStepsRemaining';
}

function step(board: Board, state: GameState, to: SquareId): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  const effect = classifyStep(board, state.turn, to);
  if (effect === 'undo') return undoStep(state);
  if (effect !== 'advance') return rejected(state, effect);
  const from = headOf(state.turn);
  const next: GameState = {
    ...state,
    turn: { ...state.turn, path: [...state.turn.path, to] },
  };
  return {
    state: next,
    events: [{ type: 'stepped', from, to, remaining: remainingSteps(next) }],
  };
}

function undoStep(state: GameState): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  const { path } = state.turn;
  if (path.length < 2) return rejected(state, 'nothingToUndo');
  const from = headOf(state.turn);
  const to = path[path.length - 2]!;
  const next: GameState = { ...state, turn: { ...state.turn, path: path.slice(0, -1) } };
  return {
    state: next,
    events: [{ type: 'stepUndone', from, to, remaining: remainingSteps(next) }],
  };
}

function confirmMove(state: GameState): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  if (remainingSteps(state) > 0) return rejected(state, 'stepsRemaining');
  const from = state.president.position;
  const to = headOf(state.turn);
  return {
    state: { ...state, president: { position: to }, turn: { phase: 'awaitingRoll' } },
    events: [{ type: 'moveConfirmed', from, to }],
  };
}
