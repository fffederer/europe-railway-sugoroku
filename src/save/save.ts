import { sectionSquares, type Board } from '../board/types';
import {
  CPU_LEVELS,
  MAX_PRESIDENTS,
  MAX_YEARS,
  MIN_PRESIDENTS,
  MIN_YEARS,
  PRESIDENT_COLORS,
  drawShopLineups,
  hasCardShop,
  shopCards,
  type GameState,
} from '../engine/engine';
import { mulberry32 } from '../engine/random';

/**
 * セーブ: ゲーム状態を、ブラウザ内の保存領域の保存枠に保存し、読み込む。
 * ゲーム状態は乱数源の状態も含むので、読み込んだ状態から続けると、保存せずに続けたときと同じ結果になる。
 */

/** 保存枠の数。枠の番号は 0 始まり。 */
export const SLOT_COUNT = 3;

/**
 * 保存データの形式の版番号。保存する形(ゲーム状態の持ち方を含む)を変えたら上げる。
 * 5 は、同梱の盤面を格子の盤面に切り替えた版。6 は、カード売り場の今月の品ぞろえを加えた版。6 は、カード売り場の今月の品ぞろえを加えた版。
 */
export const SAVE_FORMAT_VERSION = 6;
/** 読み込める形式の版番号。5 は、カード売り場の品ぞろえの記録がない形式。 */
const READABLE_VERSIONS: ReadonlySet<number> = new Set([5, SAVE_FORMAT_VERSION]);

/**
 * 格子の盤面に切り替える前の、古い盤面で保存した版(2〜4)。マスも駅も今の盤面と合わないので再開できず、読み込むときに捨てる。
 */
const OLD_BOARD_VERSIONS: ReadonlySet<number> = new Set([2, 3, 4]);

/** 保存領域。ブラウザの localStorage を渡す。 */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * 読めない保存データの問題。
 * corrupted は、壊れているか、いまの盤面に合わない。unsupportedVersion は、この版では読めない形式の版番号。
 */
export type SaveProblem = 'corrupted' | 'unsupportedVersion';

/**
 * 保存枠の中身。
 * empty は、何も保存していない枠。saved は、読み込めるゲーム。savedAt は保存した時刻(Date.now() の値)。
 * broken は、保存データが読めない枠。ほかの枠には影響しない。
 * discarded は、古い盤面で保存したデータがあったので、読み込むときに捨てた枠(空の枠と同じく使える)。
 */
export type SlotContent =
  | { kind: 'empty' }
  | { kind: 'saved'; state: GameState; savedAt: number }
  | { kind: 'broken'; problem: SaveProblem }
  | { kind: 'discarded' };

const keyOf = (slot: number): string => `europe-railway-sugoroku/save/${slot}`;

/**
 * ゲーム状態を保存枠 slot に保存する。前に保存していたものは置き換わる。
 * 保存するのは、番の初め(月の変わり目など)か、終わったゲームの状態。番の途中の状態は、読み込めない。
 * 保存できなかったら(保存領域がいっぱい、使えないなど) false を返す。
 */
export function saveGame(
  storage: SaveStorage,
  slot: number,
  state: GameState,
  savedAt: number,
): boolean {
  try {
    storage.setItem(keyOf(slot), JSON.stringify({ version: SAVE_FORMAT_VERSION, savedAt, state }));
    return true;
  } catch {
    return false;
  }
}

/** 保存枠 slot を空にする。 */
export function clearSlot(storage: SaveStorage, slot: number): void {
  try {
    storage.removeItem(keyOf(slot));
  } catch {
    // 保存領域が使えないときは、もともと何も保存できていない。
  }
}

/**
 * すべての保存枠の中身を、枠の番号の順に返す。
 * 保存データは、盤面 board の上のゲームとして確かめる。保存領域が使えないときは、どの枠も空として返す。
 * 古い盤面で保存したデータは、保存領域から消して discarded として返す。
 */
export function loadSlots(storage: SaveStorage, board: Board): SlotContent[] {
  return Array.from({ length: SLOT_COUNT }, (_, slot) => loadSlot(storage, board, slot));
}

function loadSlot(storage: SaveStorage, board: Board, slot: number): SlotContent {
  let text: string | null;
  try {
    text = storage.getItem(keyOf(slot));
  } catch {
    return { kind: 'empty' };
  }
  if (text === null) return { kind: 'empty' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { kind: 'broken', problem: 'corrupted' };
  }
  if (!isRecord(data) || !isNonNegativeInteger(data.version)) return { kind: 'broken', problem: 'corrupted' };
  if (OLD_BOARD_VERSIONS.has(data.version)) {
    clearSlot(storage, slot);
    return { kind: 'discarded' };
  }
  if (!READABLE_VERSIONS.has(data.version)) return { kind: 'broken', problem: 'unsupportedVersion' };
  const { savedAt } = data;
  const state = restockShops(board, relocatePresidents(board, data.state));
  if (typeof savedAt !== 'number' || !Number.isFinite(savedAt) || !isGameState(board, state)) {
    return { kind: 'broken', problem: 'corrupted' };
  }
  return { kind: 'saved', state, savedAt };
}

/**
 * 盤面の路線を引き直して、保存したときに社長がいたマスがいまの盤面にないときは、そのマスがあった駅間の駅へ移す。
 * 格子の盤面の駅以外のマスの ID は「駅.駅.番号」(分岐した線では、さらに「.駅.番号」が続く)なので、始めの駅へ移す。
 * 始めが駅でなければ、そのままにする(読めないデータになる)。
 */
function relocatePresidents(board: Board, state: unknown): unknown {
  if (!isRecord(state) || !Array.isArray(state.presidents)) return state;
  const ids = new Set(board.squares.map((square) => square.id));
  const stations = new Set(board.squares.filter((square) => square.kind === 'station').map((square) => square.id));
  const relocate = (position: unknown): unknown => {
    if (typeof position !== 'string' || ids.has(position)) return position;
    const first = position.split('.')[0]!;
    return stations.has(first) ? first : position;
  };
  return {
    ...state,
    presidents: state.presidents.map((president: unknown) =>
      isRecord(president) ? { ...president, position: relocate(president.position) } : president,
    ),
  };
}

/**
 * カード売り場の品ぞろえの記録がないか、いまの盤面の売り場やカードと合わないときは、今月分を抽選し直す。
 * ほかの記録は変えない。
 */
function restockShops(board: Board, state: unknown): unknown {
  if (!isRecord(state) || !isNonNegativeInteger(state.rngState) || isShopLineups(board, state.shopLineups)) return state;
  const { lineups, rngState } = drawShopLineups(board, mulberry32, state.rngState);
  return { ...state, shopLineups: lineups, rngState };
}

/** 盤面 board のすべての売り場に、売り場に置けるカードが並んでいるか。 */
function isShopLineups(board: Board, value: unknown): boolean {
  if (!isRecord(value)) return false;
  const sold = new Set(shopCards(board).map((card) => card.id));
  const shops = board.squares.filter((square) => hasCardShop(board, square.id)).map((square) => square.id);
  return (
    Object.keys(value).length === shops.length &&
    shops.every((id) => {
      const lineup = value[id];
      return Array.isArray(lineup) && lineup.length > 0 && lineup.every((card) => sold.has(card));
    })
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 0 以上の整数か。 */
function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

/**
 * 盤面 board の上の、番の初めか終わったゲームの状態として、形と中身が合っているか。
 * 合わない状態をエンジンに渡すと、途中で動かなくなるので、読み込むときにここで止める。
 */
function isGameState(board: Board, value: unknown): value is GameState {
  if (!isRecord(value)) return false;
  const {
    rngState,
    years,
    presidents,
    elapsedMonths,
    currentIndex,
    turn,
    destination,
    owners,
    kobold,
    quiz,
    closedSections,
    arrivalStreak,
  } = value;
  if (!isNonNegativeInteger(rngState)) return false;
  if (typeof quiz !== 'boolean') return false;
  if (!isNonNegativeInteger(years) || years < MIN_YEARS || years > MAX_YEARS) return false;
  if (!isNonNegativeInteger(elapsedMonths) || elapsedMonths >= years * 12) return false;

  const squares = new Map(board.squares.map((square) => [square.id, square]));
  const cards = new Set(board.cards.map((card) => card.id));
  const properties = new Set(
    board.squares.flatMap((square) =>
      square.kind === 'station' ? square.properties.map((property) => property.id) : [],
    ),
  );

  if (!Array.isArray(presidents)) return false;
  const count = presidents.length;
  if (count < MIN_PRESIDENTS || count > MAX_PRESIDENTS) return false;
  const isPresidentIndex = (index: unknown): boolean => isNonNegativeInteger(index) && index < count;
  const isPresident = (president: unknown): boolean => {
    if (!isRecord(president)) return false;
    const { name, color, cpu, position, money, hand, restMonths, slow, visited, quizzesAsked, quizzesCorrect } =
      president;
    return (
      Array.isArray(visited) &&
      visited.every((id) => typeof id === 'string' && squares.get(id)?.kind === 'station') &&
      new Set(visited).size === visited.length &&
      isNonNegativeInteger(quizzesAsked) &&
      isNonNegativeInteger(quizzesCorrect) &&
      quizzesCorrect <= quizzesAsked &&
      typeof name === 'string' &&
      name !== '' &&
      PRESIDENT_COLORS.some((known) => known === color) &&
      (cpu === null || CPU_LEVELS.some((level) => level === cpu)) &&
      typeof position === 'string' &&
      squares.has(position) &&
      typeof money === 'number' &&
      Number.isFinite(money) &&
      Array.isArray(hand) &&
      hand.every(
        (held) =>
          isRecord(held) &&
          typeof held.card === 'string' &&
          cards.has(held.card) &&
          isNonNegativeInteger(held.remainingUses) &&
          held.remainingUses > 0,
      ) &&
      isNonNegativeInteger(restMonths) &&
      (slow === null ||
        (isRecord(slow) && isNonNegativeInteger(slow.months) && isNonNegativeInteger(slow.maxFace) && slow.maxFace > 0))
    );
  };
  if (!presidents.every(isPresident)) return false;
  if (new Set(presidents.map((president) => president.color)).size < count) return false;

  if (!isPresidentIndex(currentIndex)) return false;
  if (!isRecord(turn) || (turn.phase !== 'awaitingRoll' && turn.phase !== 'gameOver')) return false;
  if (typeof destination !== 'string' || squares.get(destination)?.kind !== 'station') return false;
  if (!isRecord(owners)) return false;
  for (const [property, owner] of Object.entries(owners)) {
    if (!properties.has(property) || !isPresidentIndex(owner)) return false;
  }
  if (
    !Array.isArray(closedSections) ||
    !closedSections.every(
      (section) =>
        isRecord(section) &&
        typeof section.from === 'string' &&
        typeof section.to === 'string' &&
        sectionSquares(board, { from: section.from, to: section.to }) !== undefined,
    )
  ) {
    return false;
  }
  if (
    arrivalStreak !== null &&
    !(isRecord(arrivalStreak) && isPresidentIndex(arrivalStreak.president) && isNonNegativeInteger(arrivalStreak.count) && arrivalStreak.count > 0)
  ) {
    return false;
  }
  return kobold === null || isPresidentIndex(kobold);
}
