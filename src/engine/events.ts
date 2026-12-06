import {
  MONEY_UNIT,
  neighborsOf,
  sectionSquares,
  type Board,
  type EventPropertyTarget,
  type Property,
  type RandomEventEffect,
  type Section,
  type SquareId,
} from '../board/types';
import { calendar, ownerOf, type GameState, type Result } from './engine';
import type { RandomSource } from './random';

/**
 * ランダムイベント: 毎月の初めに、その月に起きるイベントを抽選し、効果を及ぼす。
 * イベントの定義(条件、確率、効果の値)は盤面データが持ち、ここには効果の種類ごとの処理を登録する。
 * 新しい種類の効果は、RandomEventEffect に種類を足し、EFFECTS に処理を足す。あわせて、盤面の検証
 * (board/validate.ts の isSoundEvent)と、窓の影響の書き方(screen/random-event.ts の impact)にも種類を足す。
 */

/** イベントで社長の所持金が動いた結果。amount は増減した金額(減ったときは負)、money は増減後の所持金。 */
export type EventMoneyChange = { president: number; amount: number; money: number };

/**
 * 効果の処理。効果を及ぼした状態と、所持金が動いた社長ごとの結果を返す。
 * いま起こせない(効果の及ぶ相手がいない)ときは null を返し、そのイベントは抽選しない。
 * 乱数は使わない。
 */
type EffectHandler<E extends RandomEventEffect> = (
  board: Board,
  state: GameState,
  effect: E,
) => { state: GameState; changes: EventMoneyChange[] } | null;

/** 対象の物件。盤面の駅の順、駅の中の物件の順に並ぶ。 */
function targetProperties(board: Board, target: EventPropertyTarget): Property[] {
  return board.squares.flatMap((square) => {
    if (square.kind !== 'station') return [];
    if ('properties' in target) return square.properties.filter((p) => target.properties.includes(p.id));
    if (!target.stations.includes(square.id)) return [];
    return square.properties.filter((p) => !target.industry || p.industry === target.industry);
  });
}

/**
 * 対象の物件の持ち主ごとに、持っている対象の物件の定価の合計の percent(%)だけ所持金を増減する(sign が -1 なら払う)。
 * 10万円未満は四捨五入し、0 になった社長は動かさない。所持金が動く社長が誰もいなければ(持ち主がいないなど)、null。
 */
function changeOwnersMoney(
  board: Board,
  state: GameState,
  target: EventPropertyTarget,
  percent: number,
  sign: 1 | -1,
): { state: GameState; changes: EventMoneyChange[] } | null {
  const totals = new Map<number, number>();
  for (const property of targetProperties(board, target)) {
    const owner = ownerOf(state, property.id);
    if (owner !== null) totals.set(owner, (totals.get(owner) ?? 0) + property.price);
  }
  const changes: EventMoneyChange[] = [];
  const presidents = state.presidents.map((president, index) => {
    const total = totals.get(index);
    if (total === undefined) return president;
    const amount = sign * Math.round((total * percent) / 100 / MONEY_UNIT) * MONEY_UNIT;
    if (amount === 0) return president;
    const money = president.money + amount;
    changes.push({ president: index, amount, money });
    return { ...president, money };
  });
  return changes.length > 0 ? { state: { ...state, presidents }, changes } : null;
}

const EFFECTS: {
  [K in RandomEventEffect['kind']]: EffectHandler<Extract<RandomEventEffect, { kind: K }>>;
} = {
  /** 区間を、その月の終わりまで通れなくする。 */
  closeSections: (_board, state, effect) => ({
    state: { ...state, closedSections: effect.sections },
    changes: [],
  }),
  /** 物件の持ち主が払う。払って借金になったら、その社長の次の番で止まったあとに売却の段階になる。 */
  ownersPay: (board, state, effect) => changeOwnersMoney(board, state, effect.target, effect.percent, -1),
  /** 物件の持ち主が受け取る。 */
  ownersEarn: (board, state, effect) => changeOwnersMoney(board, state, effect.target, effect.percent, 1),
};

/**
 * 月の初めのランダムイベント。いまの月が条件に合うイベントを、盤面データの表の上から順に抽選し、
 * 最初に当たった1つを起こす。どれも当たらなければ何も起きない。
 * お金が動くイベントは、対象の物件に持ち主がいなければ条件に合わないものとして、抽選しない。
 * 条件に合うイベントがない月は、乱数を使わない。
 */
export function drawMonthlyEvent(board: Board, state: GameState, random: RandomSource): Result {
  const { month } = calendar(state);
  let { rngState } = state;
  for (const definition of board.events ?? []) {
    if (!definition.months.includes(month)) continue;
    const { effect } = definition;
    const handler = EFFECTS[effect.kind] as EffectHandler<typeof effect>;
    const done = handler(board, state, effect);
    if (!done) continue;
    const drawn = random.next(rngState);
    rngState = drawn.state;
    if (drawn.value >= definition.chance) continue;
    return {
      state: { ...done.state, rngState },
      events: [{ type: 'randomEvent', eventId: definition.id, changes: done.changes }],
    };
  }
  return { state: { ...state, rngState }, events: [] };
}

/** 盤面と通れない区間の組ごとに1度だけ作る、通れない1歩("from>to")の集まり。 */
const blockedTables = new WeakMap<Board, WeakMap<readonly Section[], Set<string>>>();

function blockedStepsOf(board: Board, closed: readonly Section[]): Set<string> {
  const byBoard = blockedTables.get(board) ?? new WeakMap<readonly Section[], Set<string>>();
  blockedTables.set(board, byBoard);
  const known = byBoard.get(closed);
  if (known) return known;
  const blocked = new Set<string>();
  for (const section of closed) {
    const squares = sectionSquares(board, section);
    if (!squares) continue;
    // 駅から駅間に入る1歩だけを止める。駅間の途中にいる社長は、どちら向きにも進める。
    // 駅間の途中に分岐点があり、駅から分岐点までをほかの駅間と通るなら、その駅からはほかの駅間にも入れない。
    blocked.add(`${section.from}>${squares[0] ?? section.to}`);
    blocked.add(`${section.to}>${squares.at(-1) ?? section.from}`);
  }
  byBoard.set(closed, blocked);
  return blocked;
}

/** マス from から隣のマス to へ、いま進めるか。通れない区間の駅から、その区間に入ることはできない。 */
export function canEnter(board: Board, state: GameState, from: SquareId, to: SquareId): boolean {
  if (state.closedSections.length === 0) return true;
  return !blockedStepsOf(board, state.closedSections).has(`${from}>${to}`);
}

/** マス id から、いま進める隣のマス(路線の並び順)。 */
export function passableNeighborsOf(board: Board, state: GameState, id: SquareId): SquareId[] {
  return neighborsOf(board, id).filter((to) => canEnter(board, state, id, to));
}

/** いま通れない区間の途中のマス。カードの効果で移動する先には選ばない。 */
export function closedSquares(board: Board, state: GameState): Set<SquareId> {
  return new Set(state.closedSections.flatMap((section) => sectionSquares(board, section) ?? []));
}
