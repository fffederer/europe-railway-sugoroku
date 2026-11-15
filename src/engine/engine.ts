import { MONEY_UNIT, neighborsOf, type Board, type Month, type SquareId } from '../board/types';
import type { RandomSource } from './random';

/** 社長の色。地図の上で社長を見分けるために使う。 */
export const PRESIDENT_COLORS = ['red', 'blue', 'green', 'orange', 'purple'] as const;
export type PresidentColor = (typeof PRESIDENT_COLORS)[number];

export const MIN_PRESIDENTS = 2;
export const MAX_PRESIDENTS = 4;
export const MIN_YEARS = 1;
export const MAX_YEARS = 99;
export const DEFAULT_YEARS = 5;

/** 初期所持金(円)。 */
export const INITIAL_MONEY = 10_000_000;

/** 援助金の基準額(円)。受け取る額は、これに年数の補正値を掛けたもの。 */
export const DESTINATION_REWARD_BASE = 112_500_000;

const MONTHS_PER_YEAR = 12;
/** 1年は4月に始まり、3月に終わる。 */
const FIRST_MONTH = 4;

/** ゲームを始めるときの設定。 */
export type GameSetup = {
  presidents: { name: string; color: PresidentColor }[];
  /** 遊ぶ年数。 */
  years: number;
};

export type SetupProblem = 'presidentCount' | 'years' | 'nameMissing' | 'colorDuplicated';

/** 所持金の単位は円。 */
export type President = {
  name: string;
  color: PresidentColor;
  position: SquareId;
  money: number;
};

/** ゲーム状態。丸ごとシリアライズできる値で、乱数源の状態も含む。 */
export type GameState = {
  rngState: number;
  years: number;
  /** 行動順に並ぶ。順番は開始時に抽選し、以後は変わらない。 */
  presidents: President[];
  /** 開始から終わった月の数。0 なら1年目の4月。ゲームが終わったあとは、最後の月のまま。 */
  elapsedMonths: number;
  /** いまの番の社長(presidents の添字)。 */
  currentIndex: number;
  turn: Turn;
  /** いまの目的地の駅。全社長に共通。 */
  destination: SquareId;
};

/** path は今回の移動で通ったマスの列。先頭は移動を始めたマス、末尾が今いるマス。 */
export type MovingTurn = { phase: 'moving'; roll: number; path: SquareId[] };

export type Turn = { phase: 'awaitingRoll' } | MovingTurn | { phase: 'gameOver' };

export type Command =
  | { type: 'rollDice' }
  /** 隣のマスへ動く。直前のマスへ戻る場合は、1歩の取り消しになる。 */
  | { type: 'step'; to: SquareId }
  /** 歩数を使い切ったマスに止まる。 */
  | { type: 'confirmMove' };

/** 所持金が増減した理由。 */
export type MoneyCause = 'plusSquare' | 'minusSquare' | 'destinationReward';

export type RejectionReason =
  | 'alreadyRolled'
  | 'notRolled'
  | 'notAdjacent'
  | 'noStepsRemaining'
  | 'stepsRemaining'
  | 'gameOver';

export type GameEvent =
  | { type: 'diceRolled'; value: number }
  | { type: 'stepped'; from: SquareId; to: SquareId; remaining: number }
  | { type: 'stepUndone'; from: SquareId; to: SquareId; remaining: number }
  /** president は行動順での番号(0始まり)。 */
  | { type: 'moveConfirmed'; president: number; from: SquareId; to: SquareId }
  /** 所持金が増減した。amount は増減した金額(減ったときは負)、money は増減後の所持金。 */
  | { type: 'moneyChanged'; president: number; cause: MoneyCause; amount: number; money: number }
  /** 社長が目的地に出目ぴったりで止まり、到着した。続けて援助金の moneyChanged と destinationChosen が返る。 */
  | { type: 'destinationReached'; president: number; destination: SquareId }
  /** 次の目的地が決まった。 */
  | { type: 'destinationChosen'; destination: SquareId }
  /** 次の社長の番になった。president は行動順での番号(0始まり)。 */
  | { type: 'turnStarted'; president: number }
  /** 全社長が1回ずつ行動して、新しい月が始まった。続けて turnStarted が返る。 */
  | { type: 'monthStarted'; year: number; month: number }
  /** 設定した年数の3月が終わった。 */
  | { type: 'gameEnded' }
  | { type: 'commandRejected'; reason: RejectionReason };

export type Result = { state: GameState; events: GameEvent[] };

/** 設定の問題の一覧。問題がなければ空。 */
export function checkSetup(setup: GameSetup): SetupProblem[] {
  const problems: SetupProblem[] = [];
  const { presidents, years } = setup;
  if (presidents.length < MIN_PRESIDENTS || presidents.length > MAX_PRESIDENTS) {
    problems.push('presidentCount');
  }
  if (!Number.isInteger(years) || years < MIN_YEARS || years > MAX_YEARS) problems.push('years');
  if (presidents.some((p) => p.name.trim() === '')) problems.push('nameMissing');
  if (new Set(presidents.map((p) => p.color)).size < presidents.length) {
    problems.push('colorDuplicated');
  }
  return problems;
}

/**
 * 全社長が開始駅にいる、最初の状態を作る。行動順はここで抽選する。
 * 問題のある設定(checkSetup で分かる)では例外を投げる。
 */
export function startGame(
  board: Board,
  setup: GameSetup,
  random: RandomSource,
  seed: number,
): GameState {
  const problems = checkSetup(setup);
  if (problems.length > 0) throw new Error(`設定に問題があります: ${problems.join(', ')}`);
  const order = shuffle(setup.presidents, random, seed);
  const presidents: President[] = order.items.map(({ name, color }) => ({
    name: name.trim(),
    color,
    position: board.startStationId,
    money: INITIAL_MONEY,
  }));
  const destination = drawDestination(board, board.startStationId, random, order.rngState);
  return {
    rngState: destination.rngState,
    years: setup.years,
    presidents,
    elapsedMonths: 0,
    currentIndex: 0,
    turn: { phase: 'awaitingRoll' },
    destination: destination.id,
  };
}

/** `excluded` を除く全駅から、目的地を抽選する。 */
function drawDestination(
  board: Board,
  excluded: SquareId,
  random: RandomSource,
  rngState: number,
): { id: SquareId; rngState: number } {
  const candidates = board.squares.filter((s) => s.kind === 'station' && s.id !== excluded);
  if (candidates.length === 0) throw new Error('目的地にできる駅がありません');
  const drawn = pickOne(candidates, random, rngState);
  return { id: drawn.item.id, rngState: drawn.rngState };
}

/** 候補から1つを抽選したものと、抽選後の乱数源の状態を返す。候補は1つ以上いる。 */
function pickOne<T>(
  candidates: readonly T[],
  random: RandomSource,
  rngState: number,
): { item: T; rngState: number } {
  const drawn = random.next(rngState);
  return { item: candidates[Math.floor(drawn.value * candidates.length)]!, rngState: drawn.state };
}

/** 並びを抽選で入れ替えたものと、抽選後の乱数源の状態を返す。 */
function shuffle<T>(
  items: readonly T[],
  random: RandomSource,
  rngState: number,
): { items: T[]; rngState: number } {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const drawn = random.next(rngState);
    rngState = drawn.state;
    const j = Math.floor(drawn.value * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return { items: result, rngState };
}

/** いまが何年目の何月か。1年は4月に始まり、3月に終わる。 */
export function calendar(state: GameState): { year: number; month: Month } {
  return {
    year: Math.floor(state.elapsedMonths / MONTHS_PER_YEAR) + 1,
    month: (((state.elapsedMonths + FIRST_MONTH - 1) % MONTHS_PER_YEAR) + 1) as Month,
  };
}

/**
 * 年数の補正値。プラスマス・マイナスマスの金額と援助金に掛ける。
 * 1年目は 1 で、毎年3月が終わるたびに、盤面データで決めた幅だけ上がる。
 */
export function yearMultiplier(board: Board, state: GameState): number {
  return 1 + board.squareAmounts.yearlyGrowth * (calendar(state).year - 1);
}

/** 設定した年数が終わり、ゲームが終わっているか。 */
export function isOver(state: GameState): boolean {
  return state.turn.phase === 'gameOver';
}

/** いまの番の社長。 */
export function currentPresident(state: GameState): President {
  return state.presidents[state.currentIndex]!;
}

/** 移動中の残り歩数。移動中でなければ 0。 */
export function remainingSteps(state: GameState): number {
  return state.turn.phase === 'moving' ? remainingIn(state.turn) : 0;
}

/** いまの番の社長がいるマス。移動中は確定前の移動先、それ以外は社長の位置。 */
export function currentSquare(state: GameState): SquareId {
  return state.turn.phase === 'moving' ? headOf(state.turn) : currentPresident(state).position;
}

/**
 * マス `from` から目的地までの、路線をたどった最短のマス数。目的地にいるときは 0。
 * 検証を通った盤面ではどのマスからも目的地へ行けるが、行けない場合は Infinity。
 */
export function distanceToDestination(board: Board, state: GameState, from: SquareId): number {
  // 目的地から幅優先でたどり、from に着いたところで止める。
  const distances = new Map<SquareId, number>([[state.destination, 0]]);
  const queue = [state.destination];
  for (let head = 0; head < queue.length; head++) {
    const id = queue[head]!;
    const distance = distances.get(id)!;
    if (id === from) return distance;
    for (const next of neighborsOf(board, id)) {
      if (distances.has(next)) continue;
      distances.set(next, distance + 1);
      queue.push(next);
    }
  }
  return Infinity;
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
  if (isOver(state)) return rejected(state, 'gameOver');
  switch (command.type) {
    case 'rollDice':
      return rollDice(state, random);
    case 'step':
      return step(board, state, command.to);
    case 'confirmMove':
      return confirmMove(board, state, random);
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
      turn: { phase: 'moving', roll: face, path: [currentPresident(state).position] },
    },
    events: [{ type: 'diceRolled', value: face }],
  };
}

/**
 * 今いるマスから `to` へ動く操作が、1歩進むことになるか、1歩の取り消しになるか、できないか。
 *
 * 直前のマスへ戻る操作は、いつでも1歩の取り消し。行き止まりでも例外はなく、
 * 往復で出目を消費することはできない。
 */
function classifyStep(
  board: Board,
  turn: MovingTurn,
  to: SquareId,
): 'advance' | 'undo' | RejectionReason {
  const previous = turn.path[turn.path.length - 2];
  if (!neighborsOf(board, headOf(turn)).includes(to)) return 'notAdjacent';
  if (to === previous) return 'undo';
  return remainingIn(turn) > 0 ? 'advance' : 'noStepsRemaining';
}

function step(board: Board, state: GameState, to: SquareId): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  const effect = classifyStep(board, state.turn, to);
  if (effect === 'undo') return undoStep(state, state.turn);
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

/** 直前の1歩を取り消す。1歩以上進んでいるときだけ呼ぶ。 */
function undoStep(state: GameState, turn: MovingTurn): Result {
  const from = headOf(turn);
  const to = turn.path[turn.path.length - 2]!;
  const next: GameState = { ...state, turn: { ...turn, path: turn.path.slice(0, -1) } };
  return {
    state: next,
    events: [{ type: 'stepUndone', from, to, remaining: remainingSteps(next) }],
  };
}

function confirmMove(board: Board, state: GameState, random: RandomSource): Result {
  if (state.turn.phase !== 'moving') return rejected(state, 'notRolled');
  if (remainingSteps(state) > 0) return rejected(state, 'stepsRemaining');
  const president = state.currentIndex;
  const from = currentPresident(state).position;
  const to = headOf(state.turn);
  const presidents = state.presidents.map((p, i) => (i === president ? { ...p, position: to } : p));
  const landed = landOnSquare(board, { ...state, presidents }, random);
  const arrived = arriveAtDestination(board, landed.state, random);
  const next = endTurn(arrived.state);
  return {
    state: next.state,
    events: [
      { type: 'moveConfirmed', president, from, to },
      ...landed.events,
      ...arrived.events,
      ...next.events,
    ],
  };
}

/** 金額に年数の補正値を掛け、万円未満を四捨五入する。 */
function adjustForYear(board: Board, state: GameState, amount: number): number {
  return Math.round((amount * yearMultiplier(board, state)) / MONEY_UNIT) * MONEY_UNIT;
}

/** いまの番の社長の所持金を amount だけ増減する(減らすときは負)。 */
function changeMoney(state: GameState, cause: MoneyCause, amount: number): Result {
  const president = state.currentIndex;
  const money = currentPresident(state).money + amount;
  return {
    state: {
      ...state,
      presidents: state.presidents.map((p, i) => (i === president ? { ...p, money } : p)),
    },
    events: [{ type: 'moneyChanged', president, cause, amount, money }],
  };
}

/**
 * いまの番の社長が止まったマスの効果。
 * プラスマスは所持金が増え、マイナスマスは減る。
 * 金額は、その月の候補から抽選したものに年数の補正値を掛け、万円未満を四捨五入する。
 */
function landOnSquare(board: Board, state: GameState, random: RandomSource): Result {
  const square = board.squares.find((s) => s.id === currentPresident(state).position);
  if (square?.kind !== 'plus' && square?.kind !== 'minus') return { state, events: [] };
  const candidates = board.squareAmounts[square.kind][calendar(state).month];
  const drawn = pickOne(candidates, random, state.rngState);
  const size = adjustForYear(board, state, drawn.item);
  const drawnState = { ...state, rngState: drawn.rngState };
  return square.kind === 'plus'
    ? changeMoney(drawnState, 'plusSquare', size)
    : changeMoney(drawnState, 'minusSquare', -size);
}

/**
 * いまの番の社長が止まったマスが目的地なら、到着になる。
 * 援助金(基準額に年数の補正値を掛けた額)を受け取り、
 * 到着した目的地を除く全駅から次の目的地を抽選する。
 */
function arriveAtDestination(board: Board, state: GameState, random: RandomSource): Result {
  const { destination } = state;
  if (currentPresident(state).position !== destination) return { state, events: [] };
  const rewarded = changeMoney(
    state,
    'destinationReward',
    adjustForYear(board, state, DESTINATION_REWARD_BASE),
  );
  const next = drawDestination(board, destination, random, rewarded.state.rngState);
  return {
    state: { ...rewarded.state, rngState: next.rngState, destination: next.id },
    events: [
      { type: 'destinationReached', president: state.currentIndex, destination },
      ...rewarded.events,
      { type: 'destinationChosen', destination: next.id },
    ],
  };
}

/**
 * 番を次の社長へ移す。全社長が行動し終えていたら月を進め、
 * 設定した年数の3月が終わっていたらゲームを終える。
 */
function endTurn(state: GameState): Result {
  const awaitingRoll: Turn = { phase: 'awaitingRoll' };
  if (state.currentIndex + 1 < state.presidents.length) {
    const currentIndex = state.currentIndex + 1;
    return {
      state: { ...state, currentIndex, turn: awaitingRoll },
      events: [{ type: 'turnStarted', president: currentIndex }],
    };
  }
  if (state.elapsedMonths + 1 >= state.years * MONTHS_PER_YEAR) {
    return { state: { ...state, turn: { phase: 'gameOver' } }, events: [{ type: 'gameEnded' }] };
  }
  const next: GameState = {
    ...state,
    elapsedMonths: state.elapsedMonths + 1,
    currentIndex: 0,
    turn: awaitingRoll,
  };
  return {
    state: next,
    events: [
      { type: 'monthStarted', ...calendar(next) },
      { type: 'turnStarted', president: next.currentIndex },
    ],
  };
}
